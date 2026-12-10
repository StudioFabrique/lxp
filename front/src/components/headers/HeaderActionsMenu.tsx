import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { Link } from "react-router";
import { cn } from "../../utils/cn";
import PermissionGuard from "../guards/PermissionGuard";
import type { HeaderAction } from "./header-actions";

type Props = {
  actions: HeaderAction[];
  className?: string;
  chatbotTarget?: string;
};

const itemClassName =
  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-field px-3 py-2 text-left text-sm font-medium outline-none data-[disabled]:cursor-default data-[disabled]:opacity-50 data-[highlighted]:bg-primary data-[highlighted]:text-primary-content";

const HeaderActionsMenu = ({ actions, className, chatbotTarget }: Props) => {
  const isPending = actions.some((action) => action.pending);

  return (
    // Non modal : une action peut ouvrir une modale sans que le menu garde la main sur le focus et le pointeur.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className={cn("group btn btn-outline btn-primary shrink-0", className)}
          data-chatbot-target={chatbotTarget}
        >
          {isPending && <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />}
          Actions rapides
          <ChevronDown
            className="size-4 transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-100 flex w-max min-w-(--radix-dropdown-menu-trigger-width) flex-col gap-1 rounded-box border border-base-300 bg-base-100 p-2 text-base-content shadow-lg"
        >
          {actions.map((action) => {
            const Icon = action.pending ? LoaderCircle : action.icon;
            const content = (
              <>
                <Icon
                  className={cn("size-4 shrink-0", action.pending && "animate-spin")}
                  aria-hidden="true"
                />
                {action.label}
              </>
            );
            const item = (
              <DropdownMenu.Item
                key={action.label}
                asChild
                disabled={action.pending}
                onSelect={action.onSelect}
              >
                {action.to ? (
                  <Link className={itemClassName} to={action.to}>
                    {content}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={cn(
                      itemClassName,
                      action.danger &&
                        "text-error data-[highlighted]:bg-error data-[highlighted]:text-error-content",
                    )}
                  >
                    {content}
                  </button>
                )}
              </DropdownMenu.Item>
            );

            return action.permission ? (
              <PermissionGuard key={action.label} {...action.permission} demoBlock>
                {item}
              </PermissionGuard>
            ) : (
              item
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};

export default HeaderActionsMenu;
