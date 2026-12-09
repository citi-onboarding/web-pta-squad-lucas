import { detailTexts } from "../lib/tracked-order-texts";
import { BackLink } from "./back-link";

export function BackToOrdersLink() {
  return <BackLink to="/pedidos">{detailTexts.back}</BackLink>;
}
