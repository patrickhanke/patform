import React, { useMemo } from "react";
import { Form } from "@repo/ui";
import { ApolloRefetch, PatstoreProject } from "@repo/types";
import {
	languages,
	plainLanguage,
	plainLanguages,
	useDataHandler
} from "@repo/provider";

const LanguageSettings = ({
	project,
	refetch
}: {
	project: PatstoreProject;
	refetch: ApolloRefetch;
}) => {
	const { updateData } = useDataHandler();

	const selectedLanguages = useMemo(
		() => plainLanguages(project?.settings?.languages),
		[project?.settings?.languages]
	);

	const formFields = useMemo(() => {
		return [
			{
				id: "languages",
				position: 3,
				name: "settings.languages",
				type: "select",
				label: "Sprachen",
				value: selectedLanguages,
				select_options: languages.map((language) => ({
					label: language.label,
					value: language.value
				})),
				isMulti: true,
				dataType: "string",
				width: 240
			},
			{
				id: "default_language",
				position: 3,
				name: "settings.default_language",
				type: "select",
				label: "Standardsprache",
				value: project?.settings?.default_language
					? plainLanguage(project.settings.default_language)
					: project?.settings?.default_language,
				select_options: languages.map((language) => ({
					label: language.label,
					value: language.value,
					disabled:
						language.value === "en" &&
						!selectedLanguages.includes("en")
				})),
				dataType: "string",
				width: 240
			}
		];
	}, [project, selectedLanguages]);
	return (
		<Form
			fields={formFields}
			data={project}
			formSubmitHandler={async (values) => {
				await updateData({
					className: "Project",
					objectId: project.objectId,
					updateObject: {
						settings: values
					}
				});
				refetch();
			}}
		/>
	);
};

export default LanguageSettings;
