package ru.djalka.design;
import android.app.*;
import android.content.*;
import android.os.*;
import android.net.Uri;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public class MainActivity extends Activity {
 static {System.loadLibrary("measure");}
 static native double roofArea(double w,double d,double rise);
 WebView web;
 static final String ROOT="https://design.local/";
 File pending;
 public void onCreate(Bundle b){
  super.onCreate(b);
  pending=new File(getCacheDir(),"export.json");
  getWindow().setStatusBarColor(0xff123e3c);
  web=new WebView(this);
  setContentView(web);
  web.setOnApplyWindowInsetsListener((v,i)->{
    if(Build.VERSION.SDK_INT>=35){
      android.graphics.Insets a=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
      v.setPadding(a.left,a.top,a.right,a.bottom);
    }
    return i;
  });
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
    public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
    public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
      String url=r.getUrl().toString();
      if(url.startsWith(ROOT)){
       String path=url.substring(ROOT.length());
       if(path.matches("(vendor/)?[a-zA-Z0-9._-]+")&&!path.contains("..")){
        try{return new WebResourceResponse(path.endsWith(".js")?"text/javascript":path.endsWith(".html")?"text/html":path.endsWith(".css")?"text/css":"text/plain","utf-8",getAssets().open(path));}catch(IOException ignored){}
       }
      }
      return new WebResourceResponse("text/plain","UTF-8",null);
    }
  });
  web.addJavascriptInterface(new Bridge(),"Studio");
  web.loadUrl(ROOT+"index.html");
 }
 void fail(){runOnUiThread(()->Toast.makeText(this,"Ошибка файла. Допустим JSON до 4 МБ",Toast.LENGTH_LONG).show());}
 public class Bridge{
  @JavascriptInterface public double roof(double w,double d,double h){return roofArea(w,d,h);}
  @JavascriptInterface public void save(String text,boolean scene){
   try(FileOutputStream f=new FileOutputStream(pending)){
    byte[] data=text.getBytes(StandardCharsets.UTF_8);if(data.length>4194304)throw new IOException();
    f.write(data);
   }catch(IOException e){fail();return;}
   runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,scene?"pascal.json":"djalka.json"),1));
  }
  @JavascriptInterface public void open(){
   runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),2));
  }
 }
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(result!=RESULT_OK||data==null||data.getData()==null)return;
  Uri uri=data.getData();
  new Thread(()->{
   try(InputStream in=code==1?new FileInputStream(pending):getContentResolver().openInputStream(uri);
       OutputStream out=code==1?getContentResolver().openOutputStream(uri,"wt"):new ByteArrayOutputStream()){
    byte[] buf=new byte[8192];int total=0,n;
    while((n=in.read(buf))!=-1){total+=n;if(total>4194304)throw new IOException();out.write(buf,0,n);}
    if(code==2){String json=out.toString();runOnUiThread(()->web.evaluateJavascript("window.loadFile("+JSONObject.quote(json)+")",null));}
    else runOnUiThread(()->Toast.makeText(this,"Файл сохранён",Toast.LENGTH_SHORT).show());
   }catch(Exception e){fail();}
  }).start();
 }
 public void onBackPressed(){web.evaluateJavascript("window.closePanel?.() || false",v->{if(!"true".equals(v))moveTaskToBack(true);});}
}
