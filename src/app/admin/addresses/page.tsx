import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, getTableColumns } from "drizzle-orm";
import { getDb } from "@/db";
import { addressSubmissions } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/admin-session";
import { AddressList } from "./address-list";
import { addressArchiveEnabled } from "./archive-guard";
import { reviewAddresses } from "./review";

export const dynamic = "force-dynamic";

export default async function AdminAddressesPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin");

  const submissions = await getDb()
    .select({ ...getTableColumns(addressSubmissions), canArchive: addressArchiveEnabled })
    .from(addressSubmissions)
    .orderBy(desc(addressSubmissions.createdAt), addressSubmissions.id);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-16">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-serif text-3xl font-light">Address Submissions</h1>
        <Link
          href="/admin"
          className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
        >
          ← Admin
        </Link>
      </div>
      {submissions.length ? (
        <AddressList rows={reviewAddresses(submissions)} canArchive={submissions[0].canArchive} />
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">No submissions yet.</p>
      )}
    </main>
  );
}
