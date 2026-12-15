
!ifndef BUILD_UNINSTALLER

!macro customInstall
    CreateDirectory "$APPDATA\Fresh Invoices"

    FileOpen $0 "$APPDATA\Fresh Invoices\database-location.txt" w
    FileWrite $0 "$INSTDIR"
    FileClose $0
!macroend

!endif
