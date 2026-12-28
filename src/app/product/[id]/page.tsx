import { StorefrontApp } from "@/components/StorefrontApp";

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  return <StorefrontApp initialTab="home" initialProductId={params.id} mode="nextjs" />;
}
