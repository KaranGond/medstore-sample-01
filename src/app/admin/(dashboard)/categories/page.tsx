import React from "react";
import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminCategoriesPage() {
  const categories = getCategories(true);
  return <AdminCategoriesClient initialCategories={categories} />;
}
