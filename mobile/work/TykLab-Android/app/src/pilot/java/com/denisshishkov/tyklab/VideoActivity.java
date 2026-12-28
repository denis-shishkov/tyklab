package com.denisshishkov.tyklab;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.*;

// A separate viewer, without access to the lab's JavaScript interfaces and storage.
public final class VideoActivity extends Activity {
    private WebView player;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        String key=getIntent().getStringExtra("lesson");
        if (!java.util.Arrays.asList("vaqHaBCwLOE-0","eAAYlSgWMg0-95","eAAYlSgWMg0-220",
                "PBI9RxyDpi8-420","0hFWeR8ybxs-0","CmOH3HjSQAY-0","EqpB2mqSQvY-0",
                "fIU1o0DZdQY-0","BXdP2-D8q9Q-0","u9PBBL0GZWI-0","hwSGQWhJLTY-0","v90c9j7yG6U-0",
                "JzMcIr6g6-0-0","5nNc4QZxBz0-0","ZXwVDRBLurU-0","KQCDN0DPgSo-0","uNax99dDJjE-0","25i-4tjpxcc-0",
                "vcH29Zwrj4s-42","O5uXmBXHPXo-25","_jf4TNFMBY0-0","RjinP5cVDT4-124","F4JL2vvYd8c-35").contains(key)) {
            finish(); return;
        }
        String id = key.substring(0,11), start = key.substring(12);
        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setFitsSystemWindows(true);
        column.setBackgroundColor(0xff091320);
        Button close = new Button(this);
        close.setText("← Вернуться к опыту");
        close.setOnClickListener(v -> finish());
        column.addView(close,-1,-2);
        player = new WebView(this);
        player.setBackgroundColor(0xff091320);
        player.getSettings().setJavaScriptEnabled(true);
        player.getSettings().setDomStorageEnabled(true);
        player.getSettings().setAllowFileAccess(false);
        player.getSettings().setAllowContentAccess(false);
        player.getSettings().setMediaPlaybackRequiresUserGesture(true);
        player.setWebChromeClient(new WebChromeClient());
        player.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r) {
                return r.isForMainFrame() || !"https".equals(r.getUrl().getScheme());
            }
        });
        column.addView(player,new LinearLayout.LayoutParams(-1,0,1));
        Button watch = new Button(this);
        watch.setText("Не играет? Открыть в YouTube ↗");
        watch.setOnClickListener(v -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.youtube.com/watch?v="+id+"&t="+start+"s")));
                finish();
            } catch(android.content.ActivityNotFoundException e) {
                Toast.makeText(this,"Нет браузера",Toast.LENGTH_SHORT).show();
            }
        });
        column.addView(watch,-1,-2);
        setContentView(column);
        String html = "<!doctype html><meta name='viewport' content='width=device-width,initial-scale=1'><style>body{margin:0;background:#091320;display:grid;place-items:center;height:100vh}iframe{border:0;width:100%;height:min(100vh,max(210px,56.25vw))}</style>"
            +"<iframe referrerpolicy='strict-origin-when-cross-origin' allowfullscreen src='https://www.youtube-nocookie.com/embed/"+id+"?playsinline=1&amp;start="+start+"'></iframe>";
        player.loadDataWithBaseURL("https://"+getPackageName()+"/",html,"text/html","UTF-8",null);
    }
    @Override protected void onPause() {if(player!=null)player.onPause();super.onPause();}
    @Override protected void onResume() {super.onResume();if(player!=null)player.onResume();}
    @Override protected void onDestroy() {
        if(player!=null){((LinearLayout)player.getParent()).removeView(player);player.destroy();}
        super.onDestroy();
    }
}
