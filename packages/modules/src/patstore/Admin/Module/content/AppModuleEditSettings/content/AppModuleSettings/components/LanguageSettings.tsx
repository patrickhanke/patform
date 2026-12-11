import { useMemo } from "react";
import { Form, SetPageData } from "@repo/ui";
import { ModuleSettings } from "@repo/types";
import { languages, plainLanguage, plainLanguages } from "@repo/provider";

const LanguageSettings = ({
	setData,
	settings
}: {
	setData: SetPageData<ModuleSettings>;
	settings: ModuleSettings;
}) => {
	const selectedLanguages = useMemo(
		() => plainLanguages(settings?.languages),
		[settings?.languages]
	);

	const formFields = useMemo(() => {
		return [
			{
				id: "languages",
				position: 3,
				name: "languages",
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
				name: "default_language",
				type: "select",
				label: "Standardsprache",
				value: settings?.default_language
					? plainLanguage(settings.default_language)
					: settings?.default_language,
				select_options: languages.map((language) => ({
					label: language.label,
					value: language.value,
					disabled:
						language.value === "en" &&
						!selectedLanguages.includes("en")
				})),
				dataType: "string",
				width: 240
			},
			{
				id: "description",
				position: 3,
				name: "description",
				type: "textarea",
				label: "Beschreibung",
				value: settings?.description,
				width: 240,
				disabled: !settings.languages || settings?.languages?.length > 2
			}
		];
	}, [selectedLanguages, settings]);

	return (
		<Form
			fields={formFields}
			data={settings}
			formSubmitHandler={(values) => {
				Object.keys(values).forEach((key) => {
					setData(`settings.${key}`, values[key] as string);
				});
			}}
			useWithDebounce
			enableReinitialize
		/>
	);
};

export default LanguageSettings;
