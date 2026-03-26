import { PropertyPageClient } from "@/components/PropertyPageClient";
import { PROPERTIES } from "@/lib/properties";

type PropertyPageProps = {
  params: { propertyId: string };
};

export function generateStaticParams() {
  return PROPERTIES.map((property) => ({ propertyId: property.id }));
}

export default function PropertyPage({ params }: PropertyPageProps) {
  return <PropertyPageClient propertyId={params.propertyId} />;
}
