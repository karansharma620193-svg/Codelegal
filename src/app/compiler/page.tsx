import Workspace from "@/components/Workspace";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Compiler" };
export default async function Page() {
  return <><h1 className="h1">Online compiler</h1><div className="lg:h-[75vh]"><Workspace signedIn={!!(await currentUser())} /></div></>;
}
