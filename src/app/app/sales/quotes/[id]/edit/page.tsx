import { QuoteForm } from "../../_components/quote-form";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuoteForm quoteId={id} />;
}
