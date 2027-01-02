import { fridayBoard, saturdayBoard, site, rides } from "./weekend";

export const destinations = {
  whatsapp: site + "/updates",
  friday: fridayBoard,
  saturday: saturdayBoard,
  bajio: rides[0].chat,
  sma: rides[1].chat,
  travel: site + "/updates#travel",
  guide: site + "/updates",
  poncho: site + "/faq",
};
export type Destination = keyof typeof destinations;
export function inviteUrl(value?: string) {
  const invite = value?.trim();
  return invite && /^https:\/\/chat\.whatsapp\.com\/[\w-]{15,40}(\?[\w=&-]+)?$/.test(invite)
    ? invite : undefined;
}
export function destination(key: string, invite?: string) {
  if (!Object.hasOwn(destinations, key)) return null;
  if (key === "whatsapp") return inviteUrl(invite) ?? destinations.guide;
  return destinations[key as Destination];
}
export const validToken = (s: string) =>
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(s);

export function emailLink(key: Destination, token?: string) {
  if (!token) return destinations[key];
  if (!validToken(token)) throw new Error("Invalid mailing token");
  return site + "/go/" + token + "/" + key;
}
