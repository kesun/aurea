using namespace System.Security.Cryptography
using namespace System.Security.Cryptography.X509Certificates
param([Parameter(Mandatory)][ipaddress]$Address)
$ErrorActionPreference='Stop'
$adapter = Get-NetIPAddress -IPAddress $Address.IPAddressToString
$profile = Get-NetConnectionProfile -InterfaceIndex $adapter.InterfaceIndex
if (!$profile.InstanceID) {throw 'Select an address on the home network.'}
$folder = if ($env:AUREA_CONFIG_DIR) { $env:AUREA_CONFIG_DIR } else { Join-Path $env:LOCALAPPDATA 'Aurea' }
New-Item -ItemType Directory -Path $folder -Force | Out-Null
$config = Join-Path $folder 'home.json'
if(Test-Path $config){
 $old=Get-Content $config -Raw | ConvertFrom-Json
 if ($old.address -ne $Address.IPAddressToString -or $old.network -ne $profile.InstanceID) {throw 'Existing home configuration differs. Check home.json before replacing certificates.'}
}else{
 $start=[DateTimeOffset]::UtcNow.AddMinutes(-10)
 $caKey=[RSA]::Create(3072)
 $key=[RSA]::Create(2048)
 try {
  $ca=[CertificateRequest]::new('CN=Aurea Home Offline',[RSA]$caKey,[HashAlgorithmName]::SHA256,[RSASignaturePadding]::Pkcs1)
  $ca.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($true,$true,0,$true))
  $ca.CertificateExtensions.Add([X509KeyUsageExtension]::new([X509KeyUsageFlags]::KeyCertSign,$true))
  $issuer=$ca.CreateSelfSigned($start,$start.AddDays(820))
  $request=[CertificateRequest]::new("CN=$Address",$key,[HashAlgorithmName]::SHA256,[RSASignaturePadding]::Pkcs1)
  $san=[SubjectAlternativeNameBuilder]::new()
  $san.AddIpAddress($Address)
  $request.CertificateExtensions.Add($san.Build())
  $usage=[OidCollection]::new()
  [void]$usage.Add([Oid]::new('1.3.6.1.5.5.7.3.1'))
  $request.CertificateExtensions.Add([X509EnhancedKeyUsageExtension]::new($usage,$false))
  $request.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($false,$false,0,$true))
  $leaf=$request.Create($issuer,$start,$start.AddDays(800),[guid]::NewGuid().ToByteArray())
  [IO.File]::WriteAllText((Join-Path $folder 'server.key'),$key.ExportPkcs8PrivateKeyPem())
  [IO.File]::WriteAllText((Join-Path $folder 'server.pem'),$leaf.ExportCertificatePem())
  [IO.File]::WriteAllBytes((Join-Path $folder 'Aurea.cer'),$issuer.RawData)
  @{address=$Address.IPAddressToString;network=$profile.InstanceID;expires=$leaf.NotAfter.ToString('yyyy-MM-dd')} | ConvertTo-Json | Set-Content $config -Encoding ascii
 }finally{
  if($issuer){$issuer.Dispose()}
  $caKey.Dispose()
  $key.Dispose()
 }
}
$startup=[Environment]::GetFolderPath('Startup')
$link=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $startup 'Aurea.lnk'))
$link.TargetPath=(Get-Command node.exe).Source
$link.WorkingDirectory=$PSScriptRoot
$link.Arguments='"'+(Join-Path $PSScriptRoot 'serve.cjs')+'"'
$link.Description='Aurea home collection server'
$link.WindowStyle=7
$link.Save()
Get-Content $config
Get-FileHash (Join-Path $folder 'Aurea.cer') | Select-Object -ExpandProperty Hash
