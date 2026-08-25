import { PageHeader } from "@/components/page-header";
import { getMessages, type Locale } from "@/i18n";

export function MemberStaticPlaceholder({
  locale,
  route,
  title,
  description,
}: {
  locale: Locale;
  route: string;
  title: string;
  description?: string;
}) {
  const messages = getMessages(locale);
  return (
    <div id="member-static-root" data-locale={locale} data-route={route}>
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader title={title} description={description} />
        <p className="text-muted mt-8" role="status">
          {messages.common.states.loading}
        </p>
        <noscript>
          <p className="text-muted mt-3">
            JavaScript is required to use member pages.
          </p>
        </noscript>
      </main>
    </div>
  );
}
