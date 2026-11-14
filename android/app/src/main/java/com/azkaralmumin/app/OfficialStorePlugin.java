package com.azkaralmumin.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "OfficialStore")
public class OfficialStorePlugin extends Plugin {
    @PluginMethod
    public void openGooglePlay(PluginCall call) {
        Intent market = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.azkar.almumin"));
        market.setPackage("com.android.vending");
        market.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(market);
        } catch (ActivityNotFoundException e) {
            Intent web = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.azkar.almumin"));
            web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { getContext().startActivity(web); }
            catch (ActivityNotFoundException unavailable) { call.reject("Google Play and browser unavailable"); return; }
        }
        call.resolve();
    }
}
