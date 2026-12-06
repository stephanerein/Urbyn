import { Navigate } from 'react-router-dom';
import { CHEMIN_DESCRIPTION, lireSelectionFacade } from '../../lib/facade';

/** Renvoie vers la description de l'habillage choisi, ou vers les services s'il n'est pas encore choisi. */
export function FacadeDescriptionRedirect() {
  const { typeFacade } = lireSelectionFacade();
  return <Navigate to={typeFacade ? CHEMIN_DESCRIPTION[typeFacade] : '/habillage-urbain/facades/services'} replace />;
}
