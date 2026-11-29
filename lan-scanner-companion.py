#!/usr/bin/env python3
"""Copy Computer LAN companion - standard-library-only Windows LAN scanner."""
import ipaddress
import json
import os
import re
import socket
import subprocess
import sys
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

ROOT = os.path.join(sys._MEIPASS, "site") if getattr(sys, "frozen", False) else os.path.dirname(os.path.abspath(__file__))
PORT = 8765
COMMON_PORTS = [80, 443, 554, 8000, 8080, 37777, 34567, 22, 23]
PRIVATE = (ipaddress.ip_network("10.0.0.0/8"), ipaddress.ip_network("172.16.0.0/12"), ipaddress.ip_network("192.168.0.0/16"))

def local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.0.2.1", 80))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()

def ipconfig_details():
    current = local_ip()
    # PowerShell network cmdlets are locale-independent on supported Windows versions.
    try:
        command = (
            "$a=Get-NetIPAddress -AddressFamily IPv4 -IPAddress '" + current + "' "
            "-ErrorAction SilentlyContinue | Select-Object -First 1; "
            "$g=Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue "
            "| Sort-Object RouteMetric | Select-Object -First 1; "
            "[pscustomobject]@{Prefix=$a.PrefixLength;Gateway=$g.NextHop} | ConvertTo-Json -Compress"
        )
        raw_json = subprocess.check_output(
            ["powershell", "-NoProfile", "-Command", command],
            text=True, errors="ignore", timeout=5,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
        ).strip()
        data = json.loads(raw_json) if raw_json else {}
        prefix = int(data["Prefix"]) if data.get("Prefix") is not None else None
        gateway = data.get("Gateway") or None
        if gateway == "0.0.0.0":
            gateway = None
        return gateway, prefix
    except Exception:
        pass
    # Fallback for systems where PowerShell networking cmdlets are unavailable.
    try:
        raw = subprocess.check_output(["ipconfig"], text=True, errors="ignore",
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except Exception:
        return None, None
    gateway = None
    mask = None
    for block in re.split(r"\n\s*\n", raw):
        if current not in block:
            continue
        for line in block.splitlines():
            m = re.search(r"Default Gateway[ .]*:\s*([0-9.]+)", line, re.I)
            if m and m.group(1) and m.group(1) != "0.0.0.0":
                gateway = m.group(1)
            m = re.search(r"Subnet Mask[ .]*:\s*([0-9.]+)", line, re.I)
            if m:
                mask = m.group(1)
        break
    prefix = None
    if mask:
        try:
            prefix = ipaddress.ip_network("0.0.0.0/" + mask).prefixlen
        except ValueError:
            pass
    return gateway, prefix

def arp_table():
    found = {}
    try:
        raw = subprocess.check_output(["arp", "-a"], text=True, errors="ignore", creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        for line in raw.splitlines():
            m = re.search(r"(\d{1,3}(?:\.\d{1,3}){3})\s+([0-9a-f-]{17})", line, re.I)
            if m:
                found[m.group(1)] = m.group(2).replace("-", ":").upper()
    except Exception:
        pass
    return found

def is_private_network(net):
    return any(net.subnet_of(p) for p in PRIVATE)

def scan_one(addr):
    ip = str(addr)
    alive = False
    try:
        r = subprocess.run(["ping", "-n", "1", "-w", "300", ip], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=1.2, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        alive = r.returncode == 0
    except Exception:
        pass
    open_ports = []
    for port in COMMON_PORTS:
        try:
            with socket.create_connection((ip, port), timeout=0.16):
                open_ports.append(port)
        except OSError:
            continue
    return {"ip": ip, "active": bool(alive or open_ports), "ping": alive, "ports": open_ports}

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def send_json(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.startswith("/api/health") or self.path.startswith("/api/network"):
            ip = local_ip()
            gateway, prefix = ipconfig_details()
            try:
                net = ipaddress.ip_interface(f"{ip}/{prefix or 24}").network
                network = str(net.network_address)
            except ValueError:
                network = ""
            return self.send_json(200, {"ok": True, "ip": ip, "gateway": gateway, "prefix": prefix, "network": network, "port": PORT})
        return super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path != "/api/scan":
            return self.send_json(404, {"ok": False, "error": "Endpoint tidak ditemukan"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size > 4096:
                return self.send_json(413, {"ok": False, "error": "Permintaan terlalu besar"})
            body = json.loads(self.rfile.read(size) or b"{}")
            network = ipaddress.ip_network(f"{body.get('network')}/{int(body.get('prefix'))}", strict=False)
            if not is_private_network(network):
                return self.send_json(400, {"ok": False, "error": "Hanya jaringan privat/LAN yang diizinkan"})
            if network.num_addresses > 1024 or network.prefixlen < 22 or network.prefixlen > 30:
                return self.send_json(400, {"ok": False, "error": "Gunakan subnet /22 sampai /30 (maksimal 1.022 host)"})
            local = ipaddress.ip_address(local_ip())
            if local not in network:
                return self.send_json(400, {"ok": False, "error": f"Subnet tidak mencakup IP laptop ({local})"})
        except Exception as exc:
            return self.send_json(400, {"ok": False, "error": f"Network/prefix tidak valid: {exc}"})
        hosts = list(network.hosts())
        arp_before = arp_table()
        results = []
        with ThreadPoolExecutor(max_workers=64) as pool:
            futures = [pool.submit(scan_one, addr) for addr in hosts]
            for future in as_completed(futures):
                try:
                    row = future.result()
                    if row["active"]:
                        row["mac"] = arp_before.get(row["ip"]) or ""
                        results.append(row)
                except Exception:
                    continue
        arp_after = arp_table()
        for row in results:
            if not row.get("mac"):
                row["mac"] = arp_after.get(row["ip"], "")
        results.sort(key=lambda x: ipaddress.ip_address(x["ip"]))
        return self.send_json(200, {"ok": True, "network": str(network), "scanned": len(hosts), "active_count": len(results), "devices": results})

    def log_message(self, fmt, *args):
        print("[TECH ZONE] " + fmt % args)

if __name__ == "__main__":
    ip = local_ip()
    print("=" * 58)
    print(" COPY COMPUTER - LAN SCANNER COMPANION")
    print("=" * 58)
    print(f" Laptop IP : {ip}")
    print(f" Buka app  : http://{ip}:{PORT}/")
    print(" Pastikan laptop dan HP berada di Wi-Fi/LAN yang sama.")
    print(" Izinkan Python pada Windows Firewall untuk jaringan Private.")
    print(" Tekan Ctrl+C untuk berhenti.")
    print("=" * 58)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
