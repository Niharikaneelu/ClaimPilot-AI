# ClaimPilot AI on Android and iOS

Use Node 22. Run from the repository root in PowerShell with the public HTTPS origin of your BFF. Omit the trailing slash. Never put server credentials in Vite variables.

```powershell
$env:VITE_API_BASE_URL="https://your-gateway.example"
npm ci --prefix frontend
npm run build --prefix frontend
Set-Location mobile
npm ci
npx cap sync
npx cap open android
```

On macOS install Xcode and CocoaPods and use `npx cap open ios`. Set the signing team and unique production identifiers. Android needs Android Studio, SDK 35 and JDK 21. Test sign-in, file selection, return from background, small screens and sign-out on both devices. Session storage is scoped to the WebView. There is no offline claims queue. Use a trusted HTTPS certificate and allow the native origins configured in the environment template. Loopback on a handset points at that handset.

Both native shells package the combined React build. Run sync after changing the endpoint or frontend. Generated public assets are ignored. Clear the build variable before subsequent local web builds.
