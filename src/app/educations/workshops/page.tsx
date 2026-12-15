import type { Metadata } from "next";
import PageHeader from "@/components/the-college/PageHeader";
import WorkshopList from "@/components/workshops/WorkshopList";
import { getWorkshops } from "@/lib/data/workshops";

export const metadata: Metadata = {
  title: "Workshops | Sri Lanka College of Radiologists",
  description:
    "Hands-on training workshops and skill-building sessions hosted by the Sri Lanka College of Radiologists.",
};

export const dynamic = "force-dynamic";

export default async function WorkshopsPage() {
  const items = await getWorkshops();

  return (
    <>
      <PageHeader
        title="Workshops"
        eyebrow="Educations"
        subtitle="Hands-on training sessions and skill-building opportunities."
      />
      <section className="py-10 sm:py-14 lg:py-16 bg-white border-t border-gray-100">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 lg:px-8">
          <WorkshopList items={items} />
        </div>
      </section>
    </>
  );
}
