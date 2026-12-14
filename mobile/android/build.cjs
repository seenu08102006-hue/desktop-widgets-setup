// Run from the project root with a JDK and Android SDK installed.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const sdk=process.argv[2]||process.env.ANDROID_HOME
const java=path.join(sdk,'platforms','android-36','android.jar')
const tools=path.join(sdk,'build-tools','35.0.0')
const dir=fs.mkdtempSync(path.resolve('dist','android-'))
const tmp=name=>path.join(dir,name)
const run=(exe,...args)=>execFileSync(exe,args,{stdio:'inherit',windowsHide:true})
const aapt=path.join(tools,'aapt2.exe')
const source='mobile/android/'
for(const sub of ['res/drawable','classes','dex'])fs.mkdirSync(tmp(sub),{recursive:true})
const ico=fs.readFileSync('assets/desk.ico')
fs.writeFileSync(tmp('res/drawable/desk.png'),ico.subarray(ico.readUInt32LE(18)))
run(aapt,'compile','--dir',tmp('res'),'-o',tmp('res.zip'))
run(aapt,'link','-o',tmp('unsigned.apk'),'-I',java,'--manifest',source+'AndroidManifest.xml','-A','dist/mobile',tmp('res.zip'))
run('javac','-encoding','UTF-8','--release','8','-classpath',java,'-d',tmp('classes'),source+'MainActivity.java')
run('jar','cf',tmp('classes.jar'),'-C',tmp('classes'),'.')
run('java','-cp',path.join(tools,'lib/d8.jar'),'com.android.tools.r8.D8','--min-api','26','--lib',java,'--output',tmp('dex'),tmp('classes.jar'))
run('jar','uf',tmp('unsigned.apk'),'-C',tmp('dex'),'classes.dex')
run(path.join(tools,'zipalign.exe'),'-p','4',tmp('unsigned.apk'),tmp('aligned.apk'))
const key=process.env.STUDY_KEY_PATH||path.resolve('dist','study-local-debug.p12')
process.env.STUDY_STORE_PASSWORD=process.env.STUDY_STORE_PASSWORD||'android'
if(!fs.existsSync(key))run('keytool','-genkeypair','-keystore',key,'-alias','study','-keyalg','RSA','-keysize','3072','-storepass:env','STUDY_STORE_PASSWORD','-validity','7300','-dname','CN=Study Desk Personal Build')
const signer=path.join(tools,'lib/apksigner.jar')
const out='dist/Study-Desk-Companion-1.3.0.apk'
run('java','-jar',signer,'sign','--ks',key,'--ks-pass','env:STUDY_STORE_PASSWORD','--out',out,tmp('aligned.apk'))
run('java','-jar',signer,'verify','--verbose',out)
run(path.join(tools,'aapt.exe'),'dump','badging',out)

