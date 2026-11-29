import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const desktopDir=path.dirname(fileURLToPath(import.meta.url));
const rootDir=path.resolve(desktopDir,"..");
const siteDir=path.join(desktopDir,"site");
const excluded=new Set([".git",".github","desktop","node_modules"]);
await mkdir(siteDir,{recursive:true});
async function copyTree(from,to){
 await mkdir(to,{recursive:true});
 for(const entry of await readdir(from,{withFileTypes:true})){
  if(excluded.has(entry.name))continue;
  const src=path.join(from,entry.name),dest=path.join(to,entry.name);
  if(entry.isDirectory())await copyTree(src,dest);else await cp(src,dest);
 }
}
await copyTree(rootDir,siteDir);
// Desktop-only assets are injected into the packaged copy; hosted web pages stay untouched.
async function injectDesktopTheme(dir){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isDirectory()){await injectDesktopTheme(file);continue;}
  if(!entry.isFile()||!entry.name.toLowerCase().endsWith(".html"))continue;
  let html=await readFile(file,"utf8");
  if(!html.includes('data-copy-computer-desktop="true"')){
   html=html.replace(/<body(\s|>)/i,'<body data-copy-computer-desktop="true"$1');
   html=html.replace(/<\/head>/i,'  <link rel="stylesheet" href="/desktop-theme.css">\n</head>');
   if(path.relative(siteDir,file).replaceAll("\\","/")==="index.html"){
    html=html.replace(/<\/body>/i,'  <script src="/desktop-launcher.js"></script>\n</body>');
   }
   await writeFile(file,html,"utf8");
  }
 }
}
await injectDesktopTheme(siteDir);
console.log("Copy Computer pages staged with desktop-only Tech Modern launcher.");
