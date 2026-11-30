"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronsUpDown, FolderOpen, Library, LogOut, Plug, Plus, Search, UserRound } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/brand/logo";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";
import { useCollectionDrop } from "@/components/library/collection-drop";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useAppUi, Kbd } from "./app-ui";

type Props = {
  user: { name: string; email: string };
  collections: { id: string; name: string; color: string; count: number }[];
  total: number;
};

export function AppSidebar({ user, collections, total }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { openQuickAdd, openCommand } = useAppUi();

  const isLibrary = pathname === "/app";
  const nav = [
    { href: "/app", label: "Library", icon: Library, active: isLibrary, badge: total },
    { href: "/app/search", label: "Search", icon: Search, active: pathname.startsWith("/app/search") },
  ];

  return (
    <Sidebar variant="inset" collapsible="offcanvas">
      <SidebarHeader className="gap-3 px-3 pt-3">
        <div className="flex items-center justify-between px-1">
          <Link href="/app" className="rounded-md focus-visible:outline-2 focus-visible:outline-ring">
            <Logo />
          </Link>
        </div>
        <button
          type="button"
          onClick={openCommand}
          className="flex h-8 items-center gap-2 rounded-lg border bg-background px-2.5 text-[13px] text-muted-foreground shadow-[0_1px_0_oklch(0_0_0/0.03)] transition-colors hover:text-foreground"
        >
          <span className="flex-1 text-left">Search…</span>
          <Kbd>⌘K</Kbd>
        </button>
      </SidebarHeader>
      <SidebarContent className="px-1">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => openQuickAdd()} className="text-foreground">
                  <span className="inline-flex size-4 items-center justify-center rounded-[5px] bg-ember text-ember-foreground">
                    <Plus className="size-3" strokeWidth={2.5} />
                  </span>
                  <span>Save a website</span>
                  <Kbd className="ml-auto">N</Kbd>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {nav.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton isActive={item.active} render={<Link href={item.href} />}>
                    <item.icon strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                  {item.badge ? <SidebarMenuBadge className="tabular text-muted-foreground">{item.badge}</SidebarMenuBadge> : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel render={<Link href="/app/collections" />}>Collections</SidebarGroupLabel>
          <SidebarGroupAction title="New collection" render={<Link href="/app/collections?new=1" />}>
            <Plus /> <span className="sr-only">New collection</span>
          </SidebarGroupAction>
          <SidebarGroupContent>
            <SidebarMenu>
              {collections.map((c) => (
                <SidebarCollection key={c.id} collection={c} active={pathname === `/app/collections/${c.id}`} />
              ))}
              {collections.length === 0 && (
                <SidebarMenuItem>
                  <SidebarMenuButton render={<Link href="/app/collections?new=1" />} className="text-muted-foreground">
                    <FolderOpen strokeWidth={1.75} /> <span>Create a collection</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

      </SidebarContent>
      <SidebarFooter className="px-2 pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton isActive={pathname.startsWith("/app/settings/mcp")} render={<Link href="/app/settings/mcp" />}>
              <Plug strokeWidth={1.75} />
              <span>MCP</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="mt-1" />}>
                <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-[13px] font-medium">{user.name}</span>
                  <span className="truncate text-[11.5px] text-muted-foreground">{user.email}</span>
                </span>
                <ChevronsUpDown className="size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
                  <DropdownMenuItem render={<Link href="/app/settings/account" />}>
                    <UserRound /> Profile
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await authClient.signOut();
                    router.push("/");
                    router.refresh();
                  }}
                >
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function SidebarCollection({ collection, active }: { collection: Props["collections"][number]; active: boolean }) {
  const { isOver, dropHandlers } = useCollectionDrop(collection.id, collection.name);

  return (
    <SidebarMenuItem {...dropHandlers}>
      <SidebarMenuButton
        isActive={active}
        className={cn("pr-8", isOver && "bg-sidebar-accent ring-2 ring-inset ring-ring/60")}
        render={<Link href={`/app/collections/${collection.id}`} />}
      >
        <span className="flex size-4 shrink-0 items-center justify-center">
          <CollectionIcon color={collection.color} />
        </span>
        <span>{collection.name}</span>
      </SidebarMenuButton>
      <SidebarMenuBadge className="tabular text-muted-foreground">{collection.count}</SidebarMenuBadge>
    </SidebarMenuItem>
  );
}
