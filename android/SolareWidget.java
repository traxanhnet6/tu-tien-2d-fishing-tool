package com.traxanhnet.solaretouch;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

// Widget màn hình chính: hiện tên máy hiện tại, chạm mở Solare Touch.
// LƯU Ý khi dựng: compile cả MainActivity.java + SolareWidget.java (+ R.java do aapt2 sinh).
public class SolareWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        String name = "Solare";
        try {
            SharedPreferences sp = ctx.getSharedPreferences("st", Context.MODE_PRIVATE);
            JSONArray profiles = new JSONArray(sp.getString("profiles", "[]"));
            int cur = Math.min(sp.getInt("current", 0), Math.max(profiles.length() - 1, 0));
            if (profiles.length() > 0) {
                JSONObject p = profiles.getJSONObject(cur);
                name = p.optString("name", "Solare") + "\n" + p.optString("host", "");
            }
        } catch (Exception ignored) {}
        for (int id : ids) {
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget);
            rv.setTextViewText(R.id.widget_text, "🎮 Solare Touch\n" + name);
            Intent i = new Intent(ctx, MainActivity.class);
            i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(ctx, id, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            rv.setOnClickPendingIntent(R.id.widget_root, pi);
            mgr.updateAppWidget(id, rv);
        }
    }
}
