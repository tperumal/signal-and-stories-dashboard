import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryView } from "@/components/story-view";
import { getData } from "@/lib/fred";
import { getStories, STORY_IDS } from "@/lib/stories";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => STORY_IDS.map((id) => ({ id }));

type Props = { params: Promise<{ id: string }> };
const find = async ({ params }: Props) => {
  const { id } = await params;
  return getStories(await getData()).find((s) => s.id === id);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const story = await find(props);
  return { title: story?.headline, description: story?.lead };
}

export default async function StoryPage(props: Props) {
  const story = await find(props);
  if (!story) notFound();
  return <StoryView take={story} />;
}
