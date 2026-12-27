import { differenceInDays, formatISO, isSameYear, startOfDay } from "date-fns";
import { useFormatter, useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { PiTimer } from "react-icons/pi";
import { Duration } from "../_components/Duration";
import { TimeEntryModal } from "../_components/TimeEntryModal";
import { TreePath } from "../_components/TreePath";

type Props = {
  id: string;
  folderId: string;
  description: string;
  depth: number;
  color: string;
  startedAt: Date;
  stoppedAt: Date;
  now: Date;
};

const capitalize = (text: string) => {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
};

export const TimeEntryTreeItem = ({
  id,
  folderId,
  description,
  depth,
  color,
  startedAt,
  stoppedAt,
  now,
}: Props) => {
  const formatDate = useFormatter();
  const locale = useLocale();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const readableDate = useMemo(() => {
    return differenceInDays(now, startedAt) < 4
      ? capitalize(
          new Intl.RelativeTimeFormat(locale, {
            numeric: "auto",
          }).format(
            differenceInDays(startOfDay(startedAt), startOfDay(now)),
            "day",
          ),
        )
      : formatDate.dateTime(
          startedAt,
          isSameYear(startedAt, now) ? "short" : "long",
        );
  }, [formatDate, startedAt, locale, now]);

  return (
    <li>
      <button
        type="button"
        className="block cursor-pointer w-full px-4 text-sm hover:bg-gray-200"
        onClick={() => {
          setIsModalOpen(true);
        }}
      >
        <TreePath depth={depth}>
          <span
            title={formatISO(startedAt)}
            className="ml-4 flex w-full min-w-0 items-center py-1.5"
          >
            <span style={{ color }}>
              <PiTimer size={20} className="mr-1 shrink-0" />
            </span>
            <span className="truncate">
              <Duration startedAt={startedAt} stoppedAt={stoppedAt} />・
              {readableDate}
            </span>
          </span>
        </TreePath>
      </button>
      {isModalOpen && (
        <TimeEntryModal
          id={id}
          defaultFolderId={folderId}
          defaultDescription={description}
          defaultStartedAt={startedAt}
          defaultStoppedAt={stoppedAt}
          onClose={() => {
            setIsModalOpen(false);
          }}
        />
      )}
    </li>
  );
};
