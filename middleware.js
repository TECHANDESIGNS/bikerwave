// Vercel only: the pass pages go through api/passi.mjs, which writes today's state into them. ?raw=1 gives the file as it is. Elsewhere (GitHub Pages, the disk) the files answer by themselves.
export const config = { matcher: ["/passi/:p*", "/:l(en|de|fr|es|nl)/passi/:p*"] };
export default function middleware(request) {
  const u = new URL(request.url); if (u.searchParams.has("raw") || !/^\/((en|de|fr|es|nl)\/)?passi\/([a-z0-9-]+\.html)?$/.test(u.pathname) || u.pathname.endsWith("/divieti.html")) return;
  const to = new URL("/api/passi", u); to.searchParams.set("p", u.pathname); return new Response(null, { headers: { "x-middleware-rewrite": to.href } });
}
