package com.techfix.os;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(ReceiptPrintPlugin.class);
        registerPlugin(BackupExportPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
