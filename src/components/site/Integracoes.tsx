import Script from "next/script";

// Google Analytics e Meta Pixel do estúdio. Só entram se o código tiver o formato certo.
export default function Integracoes({ integracoes }: { integracoes: Record<string, unknown> | null }) {
  const bruto = integracoes ?? {};
  const ga = typeof bruto.ga === "string" && /^G-[A-Z0-9]{4,20}$/.test(bruto.ga.trim()) ? bruto.ga.trim() : null;
  const pixelTxt = typeof bruto.pixel === "number" ? String(bruto.pixel) : typeof bruto.pixel === "string" ? bruto.pixel.trim() : "";
  const pixel = /^\d{5,20}$/.test(pixelTxt) ? pixelTxt : null;

  return (
    <>
      {ga && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="estudio-ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`}
          </Script>
        </>
      )}
      {pixel && (
        <Script id="estudio-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
