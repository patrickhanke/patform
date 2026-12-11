import { Suspense, type ComponentType } from "react";
import { cookies } from "next/headers";
import { fetchModuleForPage } from "./fetchModuleForPage";
import { PageSkeleton } from "@repo/ui";
import { ModuleOverviewProps, ModulePath } from "@repo/types";
import { plainLanguage, plainLanguages } from "@repo/provider";

type ModuleOverviewPageOptions<P extends ModulePath> = {
	modulePath: P;
	fallbackTitle: string;
	Overview: ComponentType<ModuleOverviewProps<P> & { projectId: string }>;
	pageHeaderButtons?: number;
};

export function createModuleOverviewPage<P extends ModulePath>({
	modulePath,
	fallbackTitle,
	Overview,
	pageHeaderButtons = 2
}: ModuleOverviewPageOptions<P>) {
	async function ModuleOverviewContent() {
		const cookieStore = await cookies();
		const sessionToken = cookieStore.get("patstore_token")?.value;
		const cookieProjectId = cookieStore.get(
			`${process.env.APP_NAME}_project_id`
		)?.value;

		const { module, projectId } = await fetchModuleForPage({
			sessionToken,
			cookieProjectId,
			path: modulePath
		});

		console.log(module);

		if (!module || !projectId) {
			return <PageSkeleton title={fallbackTitle} />;
		}

		const languages = plainLanguages(module.settings.languages);
		const defaultLanguage =
			plainLanguage(module.settings.default_language) ??
			languages[0] ??
			"de";

		return (
			<Overview
				module={module}
				projectId={projectId}
				languages={languages}
				defaultLanguage={defaultLanguage}
			/>
		);
	}

	return function ModuleOverviewPage() {
		return (
			<Suspense
				fallback={<PageSkeleton pageHeaderButtons={pageHeaderButtons} />}
			>
				<ModuleOverviewContent />
			</Suspense>
		);
	};
}
