import { USERNAME_MAX } from '@/config';
import { share, shareLinks, sharePayload } from '@/features/share/shareService';

/** What the seller may type: lowercase letters, numbers, dot, underscore, hyphen. The server has the final say. */
export const cleanUsername = (text) => text.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9._-]/g, '').slice(0, USERNAME_MAX);

/** "Mama Amina's Kitchen" -> "mamaaminaskitchen" */
export const suggestUsername = (name) => cleanUsername(name.replace(/[^A-Za-z0-9]/g, ''));

/** The seller's public page: hamads.shop/s/<username> (the link the buyer app shares). */
export const storeLink = (username) => (username ? shareLinks.store(username) : null);

export const storeLinkLabel = (username) => storeLink(username)?.replace(/^https?:\/\//, '') ?? `@${username}`;

/** Opens the share sheet with the seller's card (and their food shop card, if any). */
export function shareStore(username, name) {
    if (username) share(sharePayload.store(username, name));
}
