; GameSprout was called Game Dev Learning before 0.9.8. The installer keys its
; folder, shortcuts and uninstall entry on the app name, so without this hook an
; update would install a second copy. Instead, keep using the existing folder,
; rename its shortcuts and drop the old uninstall entry. App data lives under the
; unchanged app identifier, so progress carries over.
!macro NSIS_HOOK_PREINSTALL
  ReadRegStr $R0 SHCTX "${MANUKEY}\Game Dev Learning" ""
  ${If} $R0 != ""
  ${AndIf} ${FileExists} "$R0\${MAINBINARYNAME}.exe"
    StrCpy $INSTDIR $R0
    SetOutPath $INSTDIR
  ${EndIf}

  ${If} ${FileExists} "$SMPROGRAMS\Game Dev Learning.lnk"
    Delete "$SMPROGRAMS\${PRODUCTNAME}.lnk"
    Rename "$SMPROGRAMS\Game Dev Learning.lnk" "$SMPROGRAMS\${PRODUCTNAME}.lnk"
  ${EndIf}
  ${If} ${FileExists} "$DESKTOP\Game Dev Learning.lnk"
    Delete "$DESKTOP\${PRODUCTNAME}.lnk"
    Rename "$DESKTOP\Game Dev Learning.lnk" "$DESKTOP\${PRODUCTNAME}.lnk"
  ${EndIf}

  DeleteRegKey SHCTX "${WINDOWSUNINSTKEY}\Game Dev Learning"
  DeleteRegKey SHCTX "${MANUKEY}\Game Dev Learning"
!macroend
