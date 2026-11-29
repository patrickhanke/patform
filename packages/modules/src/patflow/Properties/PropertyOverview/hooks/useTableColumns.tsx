import { DisplayWorker } from "@repo/ui";
import { getDateLabel } from "@repo/provider";
import { Property, ApolloRefetch } from "@repo/types";
import { TableColumnEditText } from "@repo/ui";
import { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import { useDataHandler } from "@repo/provider";
import { EditProperty, TeamAssignment } from "../content";

const useTableColumns = ({
	refetch,
	refetchProperties
}: {
	refetch: ApolloRefetch;
	refetchProperties: ApolloRefetch;
}) => {
	const { updateData } = useDataHandler();
	const columns: ColumnDef<Property>[] = useMemo(
		() => [
			{
				accessorFn: (row) => (
					<TableColumnEditText
						type="string"
						columnKey="name"
						isEditable
						value={row.name}
						onChange={async (key, value) => {
							await updateData({
								className: "Property",
								objectId: row.objectId,
								updateObject: {
									[key]: value
								},
								afterSaveHandler: () => {
									refetchProperties();
								},
								onError: () => {
									console.log("error");
								}
							});
						}}
					/>
				),
				header: () => <span>Name</span>,
				id: "name",
				cell: (info) => info.getValue(),
				footer: (info) => info.column.id,
				enableSorting: true,
				sortingFn: (rowA, rowB) => {
					return rowA.original.name.localeCompare(rowB.original.name);
				}
			},
			{
				accessorFn: (row) => getDateLabel(row.createdAt),
				header: () => <span>Erstellt am</span>,
				id: "createdAt",
				cell: (info) => info.getValue(),
				footer: (info) => info.column.id,
				enableSorting: true
			},
			{
				accessorFn: (row) => (
					<DisplayWorker workerId={row?.created_by?.objectId} />
				),
				header: () => <span>Erstellt von</span>,
				id: "created_by",
				cell: (info) => info.getValue(),
				footer: (info) => info.column.id,
				disableSorting: true
			},
			{
				accessorFn: (row) => (
					<TeamAssignment
						propertyId={row.objectId}
						assignedStaff={row.assigned_staff || []}
						refetch={refetch}
					/>
				),
				header: () => <span>Zugewiesene Arbeiter</span>,
				id: "assigned_staff",
				cell: (info) => info.getValue(),
				footer: (info) => info.column.id
			},
			{
				accessorFn: (row) => (
					<>
						<EditProperty
							propertyId={row.objectId}
							refetchProperties={refetchProperties}
							refetch={refetch}
						/>
					</>
				),
				header: () => <span>Zur Objektseite</span>,
				id: "link",
				cell: (info) => info.getValue(),
				footer: (info) => info.column.id
			}
		],
		[]
	);

	return columns;
};

export default useTableColumns;
