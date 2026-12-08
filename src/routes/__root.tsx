import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider } from "../lib/auth-context";
import { supabase } from "../integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";
import { NotFoundPage, ServerErrorPage } from "@/components/error-pages";
import { GA_MEASUREMENT_ID, pageview } from "@/lib/analytics";
import { ThemeProvider, THEME_INIT_SCRIPT } from "@/lib/theme";

const GA_ENABLED = import.meta.env.PROD;

function NotFoundComponent() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    import("@/lib/analytics").then(({ trackEvent }) => {
      trackEvent("page_not_found", { page_path: window.location.pathname });
    });
  }, []);
  return <NotFoundPage />;
}

function ErrorComponent({ error, reset }: import("@tanstack/react-router").ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return <ServerErrorPage onRetry={() => { router.invalidate(); reset(); }} />;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "JB iT একাডেমি — বাংলাদেশি শিক্ষার্থীদের জন্য অনলাইন কোর্স" },
      { name: "description", content: "বাংলা ভাষায় আধুনিক অনলাইন কোর্স। ডিজিটাল আমিনশিপ শিখুন হাতে-কলমে, নিজের গতিতে।" },
      { property: "og:title", content: "JB iT একাডেমি — বাংলাদেশি শিক্ষার্থীদের জন্য অনলাইন কোর্স" },
      { property: "og:description", content: "বাংলা ভাষায় আধুনিক অনলাইন কোর্স। ডিজিটাল আমিনশিপ শিখুন হাতে-কলমে, নিজের গতিতে।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "JB iT একাডেমি — বাংলাদেশি শিক্ষার্থীদের জন্য অনলাইন কোর্স" },
      { name: "twitter:description", content: "বাংলা ভাষায় আধুনিক অনলাইন কোর্স। ডিজিটাল আমিনশিপ শিখুন হাতে-কলমে, নিজের গতিতে।" },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/0a54b69b-7995-4290-b607-a4728312c506/id-preview-3df21336--04826026-f717-452b-a8cc-8565906bfe21.lovable.app-1784528234630.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/0a54b69b-7995-4290-b607-a4728312c506/id-preview-3df21336--04826026-f717-452b-a8cc-8565906bfe21.lovable.app-1784528234630.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
      { rel: "preconnect", href: "https://tonsxmyntprstqzonjmf.supabase.co", crossOrigin: "anonymous" },
      { rel: "dns-prefetch", href: "https://img.youtube.com" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap",
      },
    ],
    scripts: GA_ENABLED
      ? [
          {
            src: `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`,
            async: true,
          },
          {
            children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}',{send_page_view:false});`,
          },
          { children: THEME_INIT_SCRIPT },
        ]
      : [{ children: THEME_INIT_SCRIPT }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);

  useEffect(() => {
    if (!GA_ENABLED) return;
    // Initial pageview
    pageview(window.location.pathname + window.location.search);
    const unsub = router.subscribe("onResolved", ({ toLocation }) => {
      pageview((toLocation.pathname ?? "") + (toLocation.searchStr ?? ""));
    });
    return () => unsub();
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <Toaster richColors position="top-right" />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
