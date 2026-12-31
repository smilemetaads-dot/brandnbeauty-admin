import {redirect} from "next/navigation";
import {resolveLegacyWorkspace} from "@/config/legacyWorkspaceRoutes";
export default async function Home({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  redirect(resolveLegacyWorkspace((await searchParams).page));
}
