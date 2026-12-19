; Tauri /UPDATE overlays files. Remove old files through the registered
; previous uninstaller, using /UPDATE to preserve workspace and shortcuts.
; Any leftover engine files are removed only inside the verified application
; engine directory, with bounded traversal and no reparse-point following.
!macro LV24_REJECT_REDIRECT PATH
  System::Call 'kernel32::GetFileAttributesW(w "${PATH}") i.r0'
  ${If} $0 = -1
    SetErrorLevel 1
    Abort "Cannot inspect existing installation path."
  ${EndIf}
  IntOp $1 $0 & 0x400
  ${If} $1 <> 0
    SetErrorLevel 1
    Abort "Refusing to update a redirected installation path."
  ${EndIf}
!macroend

Var /GLOBAL lv24Count
Var /GLOBAL lv24Depth
Var /GLOBAL lv24Error

Function Lv24CheckDeletable
  ; Input: $R6 path. Output: $R7 = 0 deletable, 1 locked/inaccessible.
  System::Call 'kernel32::CreateFileW(w "$R6", i 0x10000, i 7, p 0, i 3, i 0x02000000, p 0) p.r0'
  ${If} $0 = -1
    StrCpy $R7 1
    Return
  ${EndIf}
  System::Call 'kernel32::CloseHandle(p $0) i.r1'
  StrCpy $R7 0
FunctionEnd

Function Lv24CheckSafeDir
  ; Input: $R6 path. Output: $R9 = 0 safe directory, 1 missing, 2 unsafe.
  System::Call 'kernel32::GetFileAttributesW(w "$R6") i.r0'
  ${If} $0 = -1
    StrCpy $R9 1
    Return
  ${EndIf}
  IntOp $R8 $0 & 0x400
  ${If} $R8 <> 0
    StrCpy $R9 2
    Return
  ${EndIf}
  IntOp $R8 $0 & 0x10
  ${If} $R8 = 0
    StrCpy $R9 2
    Return
  ${EndIf}
  StrCpy $R9 0
FunctionEnd

Function Lv24CheckSafeFile
  ; Input: $R6 path. Output: $R9 = 0 safe file, 1 missing, 2 unsafe.
  System::Call 'kernel32::GetFileAttributesW(w "$R6") i.r0'
  ${If} $0 = -1
    StrCpy $R9 1
    Return
  ${EndIf}
  IntOp $R8 $0 & 0x400
  ${If} $R8 <> 0
    StrCpy $R9 2
    Return
  ${EndIf}
  IntOp $R8 $0 & 0x10
  ${If} $R8 <> 0
    StrCpy $R9 2
    Return
  ${EndIf}
  StrCpy $R9 0
FunctionEnd

Function Lv24ValidateTree
  ; Input: $R0 directory path, already verified non-reparse.
  ; Updates $lv24Error: 1 inspect, 2 redirect, 3 locked, 4 too large, 5 unexpected.
  FindFirst $R1 $R2 "$R0\*.*"
  ${If} $R2 == ""
    FindClose $R1
    Return
  ${EndIf}
  lv24_vt_loop:
    ${If} $R2 == "."
      Goto lv24_vt_next
    ${EndIf}
    ${If} $R2 == ".."
      Goto lv24_vt_next
    ${EndIf}
    StrCpy $R3 "$R0\$R2"
    System::Call 'kernel32::GetFileAttributesW(w "$R3") i.r0'
    StrCpy $R4 $0
    ${If} $R4 = -1
      StrCpy $lv24Error 1
      Goto lv24_vt_abort
    ${EndIf}
    IntOp $R5 $R4 & 0x400
    ${If} $R5 <> 0
      StrCpy $lv24Error 2
      Goto lv24_vt_abort
    ${EndIf}
    IntOp $lv24Count $lv24Count + 1
    ${If} $lv24Count > 8192
      StrCpy $lv24Error 4
      Goto lv24_vt_abort
    ${EndIf}
    IntOp $R5 $R4 & 0x10
    ${If} $R5 <> 0
      StrCpy $R6 $R3
      Call Lv24CheckDeletable
      ${If} $R7 <> 0
        StrCpy $lv24Error 3
        Goto lv24_vt_abort
      ${EndIf}
      IntOp $lv24Depth $lv24Depth + 1
      ${If} $lv24Depth > 16
        StrCpy $lv24Error 4
        Goto lv24_vt_abort
      ${EndIf}
      Push $R0
      Push $R1
      Push $R2
      Push $R4
      Push $R5
      StrCpy $R0 $R3
      Call Lv24ValidateTree
      Pop $R5
      Pop $R4
      Pop $R2
      Pop $R1
      Pop $R0
      IntOp $lv24Depth $lv24Depth - 1
      ${If} $lv24Error <> 0
        Goto lv24_vt_abort
      ${EndIf}
    ${Else}
      StrCpy $R6 $R3
      Call Lv24CheckDeletable
      ${If} $R7 <> 0
        StrCpy $lv24Error 3
        Goto lv24_vt_abort
      ${EndIf}
    ${EndIf}
  lv24_vt_next:
    ClearErrors
    FindNext $R1 $R2
    ${IfNot} ${Errors}
      Goto lv24_vt_loop
    ${EndIf}
    FindClose $R1
    Return
  lv24_vt_abort:
    FindClose $R1
    Return
FunctionEnd

Function Lv24ValidateEngine
  ; Input: $INSTDIR. Validates the previous engine tree before any mutation.
  StrCpy $lv24Error 0
  StrCpy $lv24Count 0
  StrCpy $lv24Depth 1
  FindFirst $R1 $R2 "$INSTDIR\engine\lv24-seo\*.*"
  ${If} $R2 == ""
    FindClose $R1
    Return
  ${EndIf}
  lv24_ve_loop:
    ${If} $R2 == "."
      Goto lv24_ve_next
    ${EndIf}
    ${If} $R2 == ".."
      Goto lv24_ve_next
    ${EndIf}
    StrCpy $R3 "$INSTDIR\engine\lv24-seo\$R2"
    System::Call 'kernel32::GetFileAttributesW(w "$R3") i.r0'
    StrCpy $R4 $0
    ${If} $R4 = -1
      StrCpy $lv24Error 1
      Goto lv24_ve_abort
    ${EndIf}
    IntOp $R5 $R4 & 0x400
    ${If} $R5 <> 0
      StrCpy $lv24Error 2
      Goto lv24_ve_abort
    ${EndIf}
    IntOp $lv24Count $lv24Count + 1
    ${If} $lv24Count > 8192
      StrCpy $lv24Error 4
      Goto lv24_ve_abort
    ${EndIf}
    IntOp $R5 $R4 & 0x10
    ${If} $R5 <> 0
      ${If} $R2 != "_internal"
        StrCpy $lv24Error 5
        Goto lv24_ve_abort
      ${EndIf}
      StrCpy $R6 $R3
      Call Lv24CheckDeletable
      ${If} $R7 <> 0
        StrCpy $lv24Error 3
        Goto lv24_ve_abort
      ${EndIf}
      Push $R0
      Push $R1
      Push $R2
      Push $R4
      Push $R5
      StrCpy $R0 $R3
      Call Lv24ValidateTree
      Pop $R5
      Pop $R4
      Pop $R2
      Pop $R1
      Pop $R0
      ${If} $lv24Error <> 0
        Goto lv24_ve_abort
      ${EndIf}
    ${Else}
      ${If} $R2 != "lv24-seo.exe"
        StrCpy $lv24Error 5
        Goto lv24_ve_abort
      ${EndIf}
      StrCpy $R6 $R3
      Call Lv24CheckDeletable
      ${If} $R7 <> 0
        StrCpy $lv24Error 3
        Goto lv24_ve_abort
      ${EndIf}
    ${EndIf}
  lv24_ve_next:
    ClearErrors
    FindNext $R1 $R2
    ${IfNot} ${Errors}
      Goto lv24_ve_loop
    ${EndIf}
    FindClose $R1
    Return
  lv24_ve_abort:
    FindClose $R1
    Return
FunctionEnd

Function Lv24DeleteTree
  ; Input: $R0 directory path, revalidated as a safe non-reparse directory.
  ; Deletes regular contents recursively; caller removes the directory itself.
  ; Entry list is collected before deletion so no directory handles stay open
  ; while child directories are removed.
  StrCpy $R6 $R0
  Call Lv24CheckSafeDir
  ${If} $R9 = 2
    StrCpy $lv24Error 2
    Return
  ${ElseIf} $R9 = 1
    Return
  ${EndIf}
  StrCpy $R7 0
  FindFirst $R1 $R2 "$R0\*.*"
  ${If} $R2 == ""
    FindClose $R1
    Return
  ${EndIf}
  lv24_dt_collect:
    ${If} $R2 == "."
      Goto lv24_dt_collect_next
    ${EndIf}
    ${If} $R2 == ".."
      Goto lv24_dt_collect_next
    ${EndIf}
    Push "$R0\$R2"
    IntOp $R7 $R7 + 1
  lv24_dt_collect_next:
    ClearErrors
    FindNext $R1 $R2
    ${IfNot} ${Errors}
      Goto lv24_dt_collect
    ${EndIf}
    FindClose $R1
  lv24_dt_loop:
    ${If} $R7 <= 0
      Return
    ${EndIf}
    Pop $R3
    IntOp $R7 $R7 - 1
    System::Call 'kernel32::GetFileAttributesW(w "$R3") i.r0'
    StrCpy $R4 $0
    ${If} $R4 = -1
      Goto lv24_dt_loop
    ${EndIf}
    IntOp $R5 $R4 & 0x400
    ${If} $R5 <> 0
      StrCpy $lv24Error 2
      Goto lv24_dt_drain
    ${EndIf}
    IntOp $R5 $R4 & 0x10
    ${If} $R5 <> 0
      Push $R0
      Push $R1
      Push $R2
      Push $R3
      Push $R4
      Push $R5
      Push $R6
      Push $R7
      StrCpy $R0 $R3
      Call Lv24DeleteTree
      Pop $R7
      Pop $R6
      Pop $R5
      Pop $R4
      Pop $R3
      Pop $R2
      Pop $R1
      Pop $R0
      ${If} $lv24Error <> 0
        Goto lv24_dt_drain
      ${EndIf}
      RMDir "$R3"
      System::Call 'kernel32::GetFileAttributesW(w "$R3") i.r0'
      StrCpy $R6 $0
      ${If} $R6 <> -1
        StrCpy $lv24Error 6
        Goto lv24_dt_drain
      ${EndIf}
    ${Else}
      SetFileAttributes "$R3" NORMAL
      Delete "$R3"
      System::Call 'kernel32::GetFileAttributesW(w "$R3") i.r0'
      StrCpy $R6 $0
      ${If} $R6 <> -1
        StrCpy $lv24Error 6
        Goto lv24_dt_drain
      ${EndIf}
    ${EndIf}
    Goto lv24_dt_loop
  lv24_dt_drain:
    ${If} $R7 > 0
      Pop $R3
      IntOp $R7 $R7 - 1
      Goto lv24_dt_drain
    ${EndIf}
    Return
FunctionEnd

Function Lv24CleanupEngine
  ; Input: $INSTDIR. Removes leftover files only under engine\lv24-seo.
  ; Revalidates every path component before deleting so a post-preflight swap
  ; to a reparse point cannot redirect cleanup outside the installation.
  StrCpy $lv24Error 0
  StrCpy $R6 "$INSTDIR"
  Call Lv24CheckSafeDir
  ${If} $R9 <> 0
    StrCpy $lv24Error 2
    Return
  ${EndIf}
  StrCpy $R6 "$INSTDIR\engine"
  Call Lv24CheckSafeDir
  ${If} $R9 = 2
    StrCpy $lv24Error 2
    Return
  ${ElseIf} $R9 = 1
    Return
  ${EndIf}
  StrCpy $R6 "$INSTDIR\engine\lv24-seo"
  Call Lv24CheckSafeDir
  ${If} $R9 = 2
    StrCpy $lv24Error 2
    Return
  ${ElseIf} $R9 = 1
    Return
  ${EndIf}
  StrCpy $R6 "$INSTDIR\engine\lv24-seo\_internal"
  Call Lv24CheckSafeDir
  ${If} $R9 = 2
    StrCpy $lv24Error 2
    Return
  ${ElseIf} $R9 = 0
    StrCpy $R0 "$INSTDIR\engine\lv24-seo\_internal"
    Call Lv24DeleteTree
    ${If} $lv24Error <> 0
      Return
    ${EndIf}
    RMDir "$INSTDIR\engine\lv24-seo\_internal"
    System::Call 'kernel32::GetFileAttributesW(w "$INSTDIR\engine\lv24-seo\_internal") i.r0'
    ${If} $0 <> -1
      StrCpy $lv24Error 6
      Return
    ${EndIf}
  ${EndIf}
  StrCpy $R6 "$INSTDIR\engine\lv24-seo\lv24-seo.exe"
  Call Lv24CheckSafeFile
  ${If} $R9 = 2
    StrCpy $lv24Error 2
    Return
  ${ElseIf} $R9 = 0
    SetFileAttributes "$INSTDIR\engine\lv24-seo\lv24-seo.exe" NORMAL
    Delete "$INSTDIR\engine\lv24-seo\lv24-seo.exe"
    System::Call 'kernel32::GetFileAttributesW(w "$INSTDIR\engine\lv24-seo\lv24-seo.exe") i.r0'
    ${If} $0 <> -1
      StrCpy $lv24Error 6
      Return
    ${EndIf}
  ${EndIf}
  StrCpy $R6 "$INSTDIR\engine\lv24-seo"
  Call Lv24CheckSafeDir
  ${If} $R9 = 2
    StrCpy $lv24Error 2
    Return
  ${ElseIf} $R9 = 0
    RMDir "$INSTDIR\engine\lv24-seo"
    System::Call 'kernel32::GetFileAttributesW(w "$INSTDIR\engine\lv24-seo") i.r0'
    ${If} $0 <> -1
      StrCpy $lv24Error 6
      Return
    ${EndIf}
  ${EndIf}
  StrCpy $R6 "$INSTDIR\engine"
  Call Lv24CheckSafeDir
  ${If} $R9 = 2
    StrCpy $lv24Error 2
    Return
  ${ElseIf} $R9 = 0
    RMDir "$INSTDIR\engine"
  ${EndIf}
  ClearErrors
FunctionEnd

!macro LV24_ABORT_PREVIOUS_ENGINE
  SetErrorLevel 1
  ${If} $lv24Error = 2
    Abort "Refusing to update a redirected previous engine path."
  ${ElseIf} $lv24Error = 3
    Abort "Previous engine files are in use. Close other applications and retry."
  ${ElseIf} $lv24Error = 4
    Abort "Previous engine directory exceeds safe cleanup bounds. Reinstall manually."
  ${ElseIf} $lv24Error = 5
    Abort "Unexpected files in previous engine directory. Reinstall manually into a clean directory."
  ${ElseIf} $lv24Error = 1
    Abort "Cannot inspect previous engine directory. Reinstall manually."
  ${Else}
    Abort "Previous installation cleanup did not complete. Reinstall manually."
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREINSTALL
  ${If} $UpdateMode = 1
  ${AndIf} ${FileExists} "$INSTDIR\engine\lv24-seo\*.*"
    ReadRegStr $R0 SHCTX "${MANUPRODUCTKEY}" ""
    ReadRegStr $R1 SHCTX "${UNINSTKEY}" "UninstallString"
    ${If} $R0 != "$INSTDIR"
    ${OrIf} $R1 != '$\"$INSTDIR\uninstall.exe$\"'
    ${OrIfNot} ${FileExists} "$INSTDIR\uninstall.exe"
    ${OrIfNot} ${FileExists} "$INSTDIR\engine\lv24-seo\lv24-seo.exe"
      SetErrorLevel 1
      Abort "Cannot identify previous LV24 installation. Reinstall manually into a clean directory."
    ${EndIf}
    !insertmacro LV24_REJECT_REDIRECT "$INSTDIR"
    !insertmacro LV24_REJECT_REDIRECT "$INSTDIR\engine"
    !insertmacro LV24_REJECT_REDIRECT "$INSTDIR\engine\lv24-seo"
    !insertmacro LV24_REJECT_REDIRECT "$INSTDIR\uninstall.exe"
    !insertmacro CheckIfAppIsRunning "$INSTDIR\${MAINBINARYNAME}.exe" "${PRODUCTNAME}"
    !insertmacro CheckIfAppIsRunning "$INSTDIR\engine\lv24-seo\lv24-seo.exe" "LV24 SEO engine"
    DetailPrint "Validating previous engine files before update..."
    Call Lv24ValidateEngine
    ${If} $lv24Error <> 0
      !insertmacro LV24_ABORT_PREVIOUS_ENGINE
    ${EndIf}
    DetailPrint "Removing previous registered engine before update..."
    ClearErrors
    ExecWait '"$INSTDIR\uninstall.exe" /S /UPDATE _?=$INSTDIR' $R2
    ${If} ${Errors}
    ${OrIf} $R2 != 0
    ${OrIf} ${FileExists} "$INSTDIR\${MAINBINARYNAME}.exe"
      SetErrorLevel 1
      Abort "Previous installation cleanup did not complete. Reinstall manually."
    ${EndIf}
    DetailPrint "Cleaning leftover previous engine files..."
    Call Lv24CleanupEngine
    ${If} $lv24Error <> 0
      !insertmacro LV24_ABORT_PREVIOUS_ENGINE
    ${EndIf}
    ${If} ${FileExists} "$INSTDIR\engine\lv24-seo\*.*"
      SetErrorLevel 1
      Abort "Previous installation cleanup did not complete. Reinstall manually."
    ${EndIf}
    Delete "$INSTDIR\uninstall.exe"
    SetOutPath "$INSTDIR"
  ${EndIf}
!macroend
