import { useParams } from 'react-router-dom';
import { InspectionWizard } from '../../components/InspectionWizard';
import { Notice } from '../../components/Notice';
import { LateBadge, StatusBadge } from '../../components/StatusBadge';
import { isLate } from '../../domain/status';
import { useRental } from '../../state/store';

export function OfficeReturnInspection() {
  const { id } = useParams();
  const rental = useRental(id);
  if (!rental) return <Notice tone="warning">الملف غير موجود.</Notice>;

  return (
    <>
      <div className="screen-title">
        <h1>فحص الإرجاع</h1>
        <p>
          ملف {rental.id} - {rental.car}
        </p>
      </div>
      <div className="badges">
        <StatusBadge status={rental.status} />
        {isLate(rental) && <LateBadge />}
      </div>
      <InspectionWizard key={`${rental.id}-return`} rental={rental} stage="return" />
    </>
  );
}
