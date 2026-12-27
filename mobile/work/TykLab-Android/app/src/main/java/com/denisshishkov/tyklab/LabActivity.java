package com.denisshishkov.tyklab;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import android.util.Base64;
import android.widget.Toast;

public final class LabActivity extends Activity {
    private WebView lab;
    private boolean started;
    private boolean pilot() { return getPackageName().endsWith(".school"); }
    private ValueCallback<Uri[]> selectSlide;
    private byte[] pendingExport;
    private static final int PICK_SLIDE=10, SAVE_FILE=11;
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final int NAVY = 0xff090e19;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(NAVY);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, w) -> {
                Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        lab = new WebView(this);
        root.addView(lab, -1, -1);
        setContentView(root);
        lab.setBackgroundColor(NAVY);
        WebSettings settings = lab.getSettings();
        settings.setBlockNetworkLoads(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setTextZoom(100);
        lab.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> result, FileChooserParams params) {
                if(selectSlide != null) selectSlide.onReceiveValue(null);
                selectSlide=result;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("image/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/png","image/jpeg","image/webp"});
                try { startActivityForResult(pick,PICK_SLIDE); }
                catch(android.content.ActivityNotFoundException ex){ selectSlide=null; result.onReceiveValue(null); }
                return true;
            }
        });
        lab.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) {
                String url=request.getUrl().buildUpon().fragment(null).build().toString();
                return !(ORIGIN+(request.isForMainFrame()?"Lab.html":"Museum.html")).equals(url);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                Uri u = request.getUrl();
                String file = u.getLastPathSegment();
                if (file != null && (ORIGIN + file).equals(u.buildUpon().fragment(null).build().toString()) && file.matches("[A-Za-z0-9_.-]+")) {
                    String mime = file.endsWith(".js") ? "application/javascript" : file.endsWith(".html") ?
                        "text/html" : file.endsWith(".woff2") ? "font/woff2" : "image/png";
                    try {
                        return new WebResourceResponse(mime, mime.startsWith("text") || file.endsWith(".js") ? "utf-8" : null, getAssets().open(file));
                    } catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain","utf-8",404,"Not found",null,new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView w,String url) {
                if (pilot() && !started && url.equals(ORIGIN+"Lab.html")) {
                    started=true;
                    w.evaluateJavascript("window.startFive?.()",null);
                }
                if (url.equals(ORIGIN+"Lab.html")) w.evaluateJavascript("window.webkit={messageHandlers:{shareLab:{postMessage:t=>LabShare.send(t)}}}",null);
            }
        });
        lab.addJavascriptInterface(new Object() {
            @JavascriptInterface public void photo(String data) {
                if(data==null || !data.startsWith("iVBORw0KGgo") || data.length()>12000000)return;
                final byte[] bytes;
                try{bytes=Base64.decode(data,Base64.NO_WRAP);}catch(IllegalArgumentException ex){return;}
                saveFile(bytes,"image/png","tyklab.png");
            }
            @JavascriptInterface public void csv(String text) {
                if(text==null || !text.startsWith("\uFEFF\"Участник на устройстве\"") || text.length()>=2000000)return;
                saveFile(text.getBytes(java.nio.charset.StandardCharsets.UTF_8),"text/csv","TykLab.csv");
            }
            @JavascriptInterface public void notebook(String format, String body) {
                if (body == null || body.length() > 500000) return;
                if ("csv".equals(format) && body.startsWith("\uFEFF\"№\";")) {
                    saveFile(body.getBytes(java.nio.charset.StandardCharsets.UTF_8), "text/csv", "TykLab-data.csv");
                } else if (body.startsWith("<!doctype html><html lang=\"ru\">")) {
                    if ("html".equals(format)) {
                        saveFile(body.getBytes(java.nio.charset.StandardCharsets.UTF_8), "text/html", "TykLab-report.html");
                    } else if ("print".equals(format)) {
                        runOnUiThread(() -> printNotebook(body));
                    }
                }
            }
            @JavascriptInterface public void send(String text) {
                if (text == null || text.length() > 4096 || !text.startsWith("ТыкЛаб · ")) return;
                runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND)
                        .setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"Поделиться измерениями")));
            }
        }, "LabShare");
        if (pilot()) lab.addJavascriptInterface(new Object() {
            @JavascriptInterface public void watch(String clip,int start) {
                runOnUiThread(() -> startActivity(new Intent()
                    .setClassName(LabActivity.this,"com.denisshishkov.tyklab.VideoActivity")
                    .putExtra("lesson",clip+"-"+start)));
            }
        }, "FivePlayer");
        lab.loadUrl(ORIGIN+"Lab.html");
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::back);
    }
    private WebView paper;
    private void printNotebook(String html) {
        if (paper != null || isFinishing() || isDestroyed()) return;
        android.print.PrintManager service = getSystemService(android.print.PrintManager.class);
        if (service == null) {
            Toast.makeText(this, "Служба печати недоступна. Сохрани HTML.", Toast.LENGTH_LONG).show();
            return;
        }
        paper = new WebView(this);
        WebSettings settings = paper.getSettings();
        settings.setBlockNetworkLoads(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(false);
        paper.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView page, String url) {
                if (page != paper || isFinishing() || isDestroyed()) return;
                try {
                    service.print("ТыкЛаб", page.createPrintDocumentAdapter("TykLab-report"),
                        new android.print.PrintAttributes.Builder()
                            .setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4).build());
                } catch (RuntimeException e) {
                    Toast.makeText(LabActivity.this, "Сохрани отчёт в HTML", Toast.LENGTH_LONG).show();
                } finally {
                    // Android's print adapter retains the WebView until the print job ends.
                    paper = null;
                }
            }
        });
        paper.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
    }

    private void saveFile(byte[] bytes,String mime,String name){
        runOnUiThread(()->{
            if(pendingExport!=null)return;
            pendingExport=bytes;
            try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(mime).putExtra(Intent.EXTRA_TITLE,name),SAVE_FILE);}
            catch(android.content.ActivityNotFoundException ex){pendingExport=null;Toast.makeText(LabActivity.this,"Не удалось открыть сохранение",Toast.LENGTH_LONG).show();}
        });
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        super.onActivityResult(requestCode,resultCode,data);
        Uri file=resultCode==RESULT_OK && data!=null ? data.getData() : null;
        if(file!=null && !"content".equals(file.getScheme())) file=null;
        if(requestCode==PICK_SLIDE && selectSlide!=null){
            selectSlide.onReceiveValue(file==null ? null : new Uri[]{file}); selectSlide=null;
        }
        if(requestCode==SAVE_FILE && pendingExport!=null){
            final byte[] bytes=pendingExport; pendingExport=null;
            if(file==null)return;
            final Uri dest=file;
            new Thread(()->{
                try(OutputStream stream=getContentResolver().openOutputStream(dest)){
                    if(stream==null)throw new IOException();
                    stream.write(bytes);
                }catch(Exception e){runOnUiThread(()->Toast.makeText(this,"Ошибка записи файла",Toast.LENGTH_LONG).show());}
            }).start();
        }
    }
    private void back() {
        lab.evaluateJavascript("(()=>{if(window.backMuseum?.())return true;const m=document.querySelector('dialog[open]');if(m){m.close();return true}const z=document.querySelector('.full #zoom');if(z){z.click();return true}return false})()",r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }
    @Override public void onBackPressed(){ back(); }
    @Override protected void onPause() {
        lab.evaluateJavascript("window.dispatchEvent(new Event('labpause'))",null);
        lab.onPause();
        super.onPause();
    }
    @Override protected void onResume() { super.onResume(); lab.onResume(); }
    @Override protected void onDestroy() { if (paper != null) paper.destroy(); lab.destroy(); super.onDestroy(); }
}
