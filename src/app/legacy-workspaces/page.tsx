import {AdminAccessBoundary} from "@/components/admin/AdminAccessBoundary";
import {legacyOwnerWorkspaces} from "@/config/legacyWorkspaceRoutes";
import LegacyWorkspace from "./LegacyWorkspace";
import Link from "next/link";
export default async function LegacyWorkspacePage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
 const page=(await searchParams).page;
 return <AdminAccessBoundary ownerOnly><div className="relative z-[100] border-b bg-amber-50 p-3 text-sm text-amber-950">
  Legacy workspace · owner only · some prototype panels may use sample values; confirm operational data in canonical workspaces. <Link className="underline" href="/dashboard">Go to live dashboard</Link>
 </div>{typeof page==="string"&&(legacyOwnerWorkspaces as readonly string[]).includes(page)?<LegacyWorkspace/>:
 <main className="p-6"><h1 className="text-xl font-bold">Preserved legacy workspaces</h1><ul>{legacyOwnerWorkspaces.map(label=><li key={label}><Link href={"/legacy-workspaces?page="+encodeURIComponent(label)}>{label}</Link></li>)}</ul></main>}</AdminAccessBoundary>
}
