import {
  Box,
  PanelsTopLeft,
  Waypoints,
  Braces,
  Database,
  Table2,
  FunctionSquare,
  TicketPercent,
  FileSpreadsheet,
  FileOutput,
} from "lucide-react";
import samples from "../sample.json";
export type Project = keyof typeof samples;
export type Item = (typeof samples)[Project]["nodes"][number];
type Style = {
  title: string;
  description: string;
  icon: typeof Box;
  tone: string;
  x: number;
  y: number;
};
export const styles: Record<string, Style> = {
  "/checkout/total": {
    title: "Checkout form",
    description: "Submits the cart to the checkout endpoint.",
    icon: PanelsTopLeft,
    tone: "sky",
    x: 50,
    y: 9,
  },
  quote_total: {
    title: "Quote total",
    description: "Handles the POST request and returns the calculated total.",
    icon: Waypoints,
    tone: "purple",
    x: 50,
    y: 29,
  },
  checkout: {
    title: "Checkout service",
    description: "Reads the cart subtotal and passes it to pricing.",
    icon: Braces,
    tone: "indigo",
    x: 50,
    y: 49,
  },
  calculate_total: {
    title: "Calculate total",
    description:
      "Applies the discount when coupons are enabled, then rounds the final amount to cents.",
    icon: FunctionSquare,
    tone: "blue",
    x: 29,
    y: 70,
  },
  coupon_discount: {
    title: "Coupon discount",
    description:
      "Calculates a 10% discount. COUPONS_ENABLED is currently false.",
    icon: TicketPercent,
    tone: "amber",
    x: 29,
    y: 91,
  },
  cart_subtotal: {
    title: "Cart subtotal",
    description:
      "Reads item amounts in cents and converts the sum to currency units.",
    icon: Database,
    tone: "teal",
    x: 71,
    y: 70,
  },
  cart_items: {
    title: "Cart items",
    description: "Stores the item amounts used to calculate the cart subtotal.",
    icon: Table2,
    tone: "teal",
    x: 71,
    y: 91,
  },
  export_rows: {
    title: "Export rows",
    description: "Writes rows from the supplied dataset to a CSV stream.",
    icon: FileOutput,
    tone: "blue",
    x: 50,
    y: 34,
  },
  writer: {
    title: "Create writer",
    description: "Creates the CSV writer using default settings.",
    icon: FileSpreadsheet,
    tone: "purple",
    x: 29,
    y: 66,
  },
  writerows: {
    title: "Write data",
    description: "Sends each data row directly to the output.",
    icon: Table2,
    tone: "teal",
    x: 71,
    y: 66,
  },
};
export const file = (n: Item) => n.path.split("/").pop() + ":" + n.line;
export function Tile({ item }: { item: Item }) {
  const { tone, icon: Icon } = styles[item.symbol];
  return (
    <span className={"tile " + tone}>
      <Icon size={21} strokeWidth={1.9} />
    </span>
  );
}
