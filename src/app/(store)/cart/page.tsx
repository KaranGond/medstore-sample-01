import React from "react";
import { CartCheckoutClient } from "@/components/CartCheckoutClient";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function CartPage() {
  const settings = getSettings();
  return <CartCheckoutClient settings={settings} />;
}
