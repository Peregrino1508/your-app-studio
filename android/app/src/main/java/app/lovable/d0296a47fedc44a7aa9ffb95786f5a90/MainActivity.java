package app.lovable.d0296a47fedc44a7aa9ffb95786f5a90;

import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.widget.FrameLayout;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

public class MainActivity extends BridgeActivity {

    private View fullscreenView;
    private WebChromeClient.CustomViewCallback fullscreenCallback;
    private OnBackPressedCallback exitFullscreenOnBack;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        reserveSystemBarsSpace();
        setUpVideoFullscreen();
    }

    // No Android 15+ o app ocupa a tela toda. Aqui reservamos o espaço da barra da hora,
    // dos botões de navegação, do recorte da câmera e do teclado, para nada ficar por cima do site.
    private void reserveSystemBarsSpace() {
        View content = findViewById(android.R.id.content);
        content.setBackgroundColor(Color.parseColor("#121212"));

        int areas = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime();
        ViewCompat.setOnApplyWindowInsetsListener(content, (view, insets) -> {
            Insets space = insets.getInsets(areas);
            view.setPadding(space.left, space.top, space.right, space.bottom);
            return new WindowInsetsCompat.Builder(insets).setInsets(areas, Insets.NONE).build();
        });
        ViewCompat.requestApplyInsets(content);
    }

    // Tela cheia do vídeo: esconde as barras do celular e deita a tela. Ao sair, volta tudo ao normal.
    private void setUpVideoFullscreen() {
        exitFullscreenOnBack = new OnBackPressedCallback(false) {
            @Override
            public void handleOnBackPressed() {
                hideFullscreen();
            }
        };
        getOnBackPressedDispatcher().addCallback(this, exitFullscreenOnBack);

        getBridge()
            .getWebView()
            .setWebChromeClient(
                new BridgeWebChromeClient(getBridge()) {
                    @Override
                    public void onShowCustomView(View view, CustomViewCallback callback) {
                        showFullscreen(view, callback);
                    }

                    @Override
                    public void onHideCustomView() {
                        hideFullscreen();
                    }
                }
            );
    }

    private void showFullscreen(View view, WebChromeClient.CustomViewCallback callback) {
        if (fullscreenView != null) {
            callback.onCustomViewHidden();
            return;
        }
        fullscreenView = view;
        fullscreenCallback = callback;
        view.setBackgroundColor(Color.BLACK);
        ((FrameLayout) getWindow().getDecorView()).addView(
            view,
            new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        );
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), view);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        exitFullscreenOnBack.setEnabled(true);
    }

    private void hideFullscreen() {
        if (fullscreenView == null) return;
        View view = fullscreenView;
        WebChromeClient.CustomViewCallback callback = fullscreenCallback;
        fullscreenView = null;
        fullscreenCallback = null;
        exitFullscreenOnBack.setEnabled(false);

        ((FrameLayout) getWindow().getDecorView()).removeView(view);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).show(WindowInsetsCompat.Type.systemBars());
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        if (callback != null) callback.onCustomViewHidden();
    }
}
