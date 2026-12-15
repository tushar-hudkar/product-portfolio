// General Sans (Indian Type Foundry), Maayka's body typeface (homepage Maayka stage and the Maayka page), served from Fontshare's own servers.
// Its licence (ITF Free Font License 2.0) forbids redistributing the font files, and this repository is
// public, so the files must never be copied in here; the Fontshare API is the licence's permitted route.
// The site's Content-Security-Policy allows these two hosts (next.config.ts).
export const GENERAL_SANS_CSS = "https://api.fontshare.com/v2/css?f[]=general-sans@400,401,500,600&display=swap";

export function GeneralSans() {
  return <link rel="stylesheet" href={GENERAL_SANS_CSS} precedence="default" />;
}
