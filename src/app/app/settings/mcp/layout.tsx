import { TopBar } from "@/components/app/page-header";

export default function McpLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopBar crumbs={<span className="font-medium text-foreground">MCP</span>} />
      <div className="mx-auto w-full min-w-0 max-w-[900px] px-4 pb-24 pt-8 md:px-8 md:pt-12">
        {children}
      </div>
    </>
  );
}
