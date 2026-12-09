import type { Row } from '../db/schema';
import { signedUseOf } from '../labels/label-use';

/**
 * ev-40: the order of the products in the spray form. ONLY an order and a grouping: no product leaves the list and none is chosen for the person.
 * First the products with a SIGNED label for the chosen crop (the existing `signedUseOf`, no second sign-off logic), then the other products, and the fertilisers apart.
 * With no planting chosen there is no crop to look at, so nothing counts as «signed» yet; the original order is kept inside every group.
 */
export function orderProducts(products: Row[], labels: Row[], cropId: unknown): { main: Row[]; fertilisers: Row[] } {
  const hasSigned = (p: Row): boolean => cropId !== undefined && labels.some((l) => !l.deleted_at && l.product_id === p.id && l.crop_id === cropId && signedUseOf(l).known);
  const fertilisers = products.filter((p) => p.type === 'fertiliser');
  const rest = products.filter((p) => p.type !== 'fertiliser');
  return { main: [...rest.filter(hasSigned), ...rest.filter((p) => !hasSigned(p))], fertilisers };
}
