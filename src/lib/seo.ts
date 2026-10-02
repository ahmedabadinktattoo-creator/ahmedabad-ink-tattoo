import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/site-url";

type PageSeo = {
  title: string;
  description: string;
  path: string;
};

export function buildMetadata({ title, description, path }: PageSeo): Metadata {
  const cleanPath = path.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  const canonical = absoluteUrl(cleanPath);
  const socialTitle = `${title} | Ahmedabad Ink Tattoo`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: socialTitle,
      description,
      url: canonical,
      type: "website",
      locale: "en_IN",
      siteName: "Ahmedabad Ink Tattoo",
      images: [{ url: absoluteUrl("/opengraph-image"), width: 1200, height: 630, alt: "Ahmedabad Ink Tattoo — custom tattoo studio in Nikol" }],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [absoluteUrl("/opengraph-image")],
    },
  };
}
