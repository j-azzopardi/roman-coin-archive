// Full listing set for one group, loaded by the Listings component so every
// listing can be browsed, filtered and sorted on the page.
import { allGroups, groupFile, feedFor, feedTemplate } from "../../lib/listing-feed.mjs";
import { listings } from "../../lib/data.mjs";

export function getStaticPaths() {
  return allGroups().map((group) => ({ params: { group: groupFile(group) }, props: { group } }));
}

export function GET({ props }) {
  const body = { fetchedAt: listings.fetchedAt, ...feedTemplate(), items: feedFor(props.group) };
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
}
