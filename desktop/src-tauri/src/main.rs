#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::{net::{IpAddr, Ipv4Addr, SocketAddr, TcpStream, UdpSocket}, process::Command, sync::{Arc, Mutex}, time::Duration};

#[derive(Serialize)]
struct NetworkInfo {
    ip: String,
    gateway: String,
    network: String,
    prefix: u8,
}

#[derive(Serialize, Clone)]
struct Device {
    ip: String,
    ping: bool,
    ports: Vec<u16>,
    mac: String,
}

#[tauri::command]
fn get_network_info() -> Result<NetworkInfo, String> {
    let socket = UdpSocket::bind("0.0.0.0:0").map_err(|e| e.to_string())?;
    socket.connect("8.8.8.8:80").map_err(|e| e.to_string())?;
    let ip = match socket.local_addr().map_err(|e| e.to_string())?.ip() {
        IpAddr::V4(v) if !v.is_loopback() => v,
        _ => return Err("Tidak menemukan IPv4 LAN aktif.".into()),
    };
    let octets = ip.octets();
    let network = format!("{}.{}.{}.0", octets[0], octets[1], octets[2]);
    let output = Command::new("cmd").args(["/C", "ipconfig"]).output().ok();
    let gateway = output.and_then(|o| {
        let text = String::from_utf8_lossy(&o.stdout).to_string();
        text.lines().find(|line| line.contains("Default Gateway") || line.contains("Gerbang Default"))
            .and_then(|line| line.split(':').last()).map(str::trim).filter(|s| !s.is_empty()).map(str::to_string)
    }).unwrap_or_default();
    Ok(NetworkInfo { ip: ip.to_string(), gateway, network, prefix: 24 })
}

fn scan_one(ip: Ipv4Addr) -> Option<Device> {
    let ip_text = ip.to_string();
    let ping = Command::new("ping").args(["-n", "1", "-w", "350", &ip_text]).output()
        .map(|o| o.status.success()).unwrap_or(false);
    let ports_to_check = [80, 443, 554, 8000, 8080, 37777, 34567, 22, 23];
    let mut ports = Vec::new();
    for port in ports_to_check {
        let addr = SocketAddr::new(IpAddr::V4(ip), port);
        if TcpStream::connect_timeout(&addr, Duration::from_millis(180)).is_ok() {
            ports.push(port);
        }
    }
    if !ping && ports.is_empty() { return None; }
    let mac = Command::new("arp").args(["-a", &ip_text]).output().ok()
        .map(|o| String::from_utf8_lossy(&o.stdout).to_string())
        .and_then(|s| s.lines().find(|line| line.contains(&ip_text)).map(|line| line.split_whitespace().nth(1).unwrap_or("").to_string()))
        .filter(|s| !s.is_empty()).unwrap_or_default();
    Some(Device { ip: ip_text, ping, ports, mac })
}

#[tauri::command]
fn scan_ip_range(start_ip: String, end_ip: String) -> Result<Vec<Device>, String> {
    let start: Ipv4Addr = start_ip.parse().map_err(|_| "IP awal tidak valid.".to_string())?;
    let end: Ipv4Addr = end_ip.parse().map_err(|_| "IP akhir tidak valid.".to_string())?;
    let a = u32::from(start);
    let b = u32::from(end);
    if b < a { return Err("IP akhir harus sama dengan atau lebih besar dari IP awal.".into()); }
    let count = b - a + 1;
    if count > 1022 { return Err("Maksimal 1.022 alamat IP dalam satu pemindaian.".into()); }
    let ips: Vec<Ipv4Addr> = (a..=b).map(Ipv4Addr::from).collect();
    let results = Arc::new(Mutex::new(Vec::<Device>::new()));
    let next = Arc::new(Mutex::new(0usize));
    std::thread::scope(|scope| {
        for _ in 0..32 {
            let results = Arc::clone(&results);
            let next = Arc::clone(&next);
            let ips = &ips;
            scope.spawn(move || loop {
                let index = { let mut n = next.lock().unwrap(); if *n >= ips.len() { return; } let i = *n; *n += 1; i };
                if let Some(device) = scan_one(ips[index]) { results.lock().unwrap().push(device); }
            });
        }
    });
    let mut found = Arc::try_unwrap(results).map_err(|_| "Gagal mengambil hasil scan.".to_string())?.into_inner().map_err(|_| "Hasil scan terkunci.".to_string())?;
    found.sort_by_key(|d| u32::from(d.ip.parse::<Ipv4Addr>().unwrap_or(Ipv4Addr::UNSPECIFIED)));
    Ok(found)
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![get_network_info, scan_ip_range])
        .run(tauri::generate_context!())
        .expect("Gagal menjalankan Copy Computer Desktop");
}
