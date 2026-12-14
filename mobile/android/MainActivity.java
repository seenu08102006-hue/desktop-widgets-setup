package local.study.desk.companion;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import android.view.WindowInsets;
import android.os.Build;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
 private WebView view;
 private ValueCallback<Uri[]> selection;
 private String pending;
 private void message(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  view=new WebView(this);
  view.setBackgroundColor(0xff0e1324);
  setContentView(view);
  if(Build.VERSION.SDK_INT>=35){
   view.setOnApplyWindowInsetsListener((v,insets)->{
    android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
    return insets;
   });
  }
  WebSettings settings=view.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);
  settings.setBlockNetworkLoads(true);
  settings.setAllowContentAccess(false);
  view.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
  });
  view.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
    if(selection!=null)selection.onReceiveValue(null);
    selection=callback;
    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),11);
    return true;
   }
  });
  view.addJavascriptInterface(new Exporter(),"StudyPhone");
  try(InputStream stream=getAssets().open("index.html"); ByteArrayOutputStream buf=new ByteArrayOutputStream()){
   byte[] block=new byte[8192];int count;
   while((count=stream.read(block))!=-1)buf.write(block,0,count);
   view.loadDataWithBaseURL("https://study.invalid/",buf.toString("UTF-8"),"text/html","utf-8",null);
  }catch(IOException err){message("Could not open bundled lessons.");}
 }
 public final class Exporter {
  @JavascriptInterface public void save(String json){
   if(json==null||json.length()>2200000)return;
   runOnUiThread(()->{
    if(pending!=null)return;
    pending=json;
    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
      .setType("application/json").putExtra(Intent.EXTRA_TITLE,"Study-mobile-notes.json"),12);
   });
  }
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
  if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
  if(request==11&&selection!=null){
   selection.onReceiveValue(uri==null?null:new Uri[]{uri});
   selection=null;
  }else if(request==12){
   String text=pending;pending=null;
   if(uri==null)return;
   if(text==null){message("Reopen Notes and export again.");return;}
   try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
    if(out==null)throw new IOException();
    out.write(text.getBytes(StandardCharsets.UTF_8));out.flush();message("Notes exported");
   }catch(Exception err){message("Could not save this file. Try another folder.");}
  }
 }
 @Override protected void onDestroy(){
  view.removeJavascriptInterface("StudyPhone");view.destroy();super.onDestroy();
 }
}
