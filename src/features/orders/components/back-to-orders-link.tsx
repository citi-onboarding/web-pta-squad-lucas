import { Link } from "react-router-dom";

import { detailTexts } from "../lib/tracked-order-texts";

export function BackToOrdersLink() {
  return (
    <Link className="underline" to="/pedidos">
      {detailTexts.back}
    </Link>
  );
}
