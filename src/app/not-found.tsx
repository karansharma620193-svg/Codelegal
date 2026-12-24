import Link from "next/link";
export default function NotFound() {
  return <div className="text-center"><h1 className="h1">Page not found</h1><Link className="btn" href="/problems">Go to problems</Link></div>;
}
