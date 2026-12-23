package com.techfix.os;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ReceiptPrint")
public class ReceiptPrintPlugin extends Plugin {
    @PluginMethod
    public void print(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            PrintManager printManager =
                (PrintManager) getContext().getSystemService(Context.PRINT_SERVICE);
            WebView webView = getBridge().getWebView();
            if (printManager == null || webView == null) {
                call.reject("O serviço de impressão não está disponível neste dispositivo.");
                return;
            }

            try {
                printManager.print(
                    "TechFix OS - Comprovante",
                    webView.createPrintDocumentAdapter("Comprovante e Garantia"),
                    new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                        .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                        .build()
                );
                call.resolve();
            } catch (RuntimeException error) {
                call.reject("Não foi possível iniciar a impressão.", error);
            }
        });
    }
}
