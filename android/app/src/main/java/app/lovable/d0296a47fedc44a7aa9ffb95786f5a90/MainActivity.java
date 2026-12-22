package app.lovable.d0296a47fedc44a7aa9ffb95786f5a90;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // No Android 15+ o app ocupa a tela toda. Aqui reservamos o espaço da barra da hora,
        // dos botões de navegação, do recorte da câmera e do teclado, para nada ficar por cima do site.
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
}
