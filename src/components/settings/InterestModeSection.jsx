import React from 'react';
import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Switch from '@material-ui/core/Switch';
import { withStyles } from '@material-ui/core/styles';
import SettingsSection from './SettingsSection';
import { COLORS } from '../../constants/colors';

const styles = {
  intro: { display: 'block', marginTop: 8, maxWidth: 520 },
  algorithms: { marginTop: 24 },
  algorithmList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxWidth: 520,
  },
  card: {
    padding: '10px 14px',
    borderRadius: 8,
    background: COLORS.subtle,
    border: `1px solid ${COLORS.border}`,
  },
  recommendedCard: {
    background: COLORS.recommendedBg,
    border: `1px solid ${COLORS.recommendedBorder}`,
  },
  cardTitle: { fontWeight: 700 },
  recommendedTitle: { color: COLORS.violet },
  footnote: { display: 'block', marginTop: 12 },
};

const InterestModeSection = ({ classes, interestMode, toggleHandler }) => (
  <SettingsSection title='Režim přiřazování směn'>
    <FormControlLabel
      control={
        <Switch
          checked={interestMode}
          onChange={toggleHandler('interestMode')}
          color='primary'
        />
      }
      label={
        <span>
          <strong>Režim zájmu</strong>
          {
            ' — zaměstnanci vyjadřují zájem, vedoucí (nebo systém) přiřazuje'
          }
        </span>
      }
    />
    <Typography
      variant='caption'
      color='textSecondary'
      className={classes.intro}
    >
      Pokud je zapnuto, zaměstnanci se nemohou ke směně přihlásit přímo.
      Místo toho vyjadřují zájem pomocí 5 úrovní:{' '}
      <strong>Chci tuto směnu</strong>, <strong>Mohu vzít</strong>,{' '}
      <strong>Jsem k dispozici</strong>, <strong>Raději ne</strong> nebo{' '}
      <strong>Nemohu</strong>. Vedoucí pak může přiřadit zaměstnance
      ručně nebo pomocí automatického přiřazení (automatika přiřazuje
      pouze první tři úrovně).
    </Typography>

    <div className={classes.algorithms}>
      <Typography
        variant='subtitle2'
        color='textSecondary'
        gutterBottom
      >
        Algoritmy automatického přiřazení
      </Typography>
      <div className={classes.algorithmList}>
        <div className={`${classes.card} ${classes.recommendedCard}`}>
          <Typography
            variant='body2'
            className={`${classes.cardTitle} ${classes.recommendedTitle}`}
          >
            MRV – Nejdříve nejtěžší ★ Doporučeno
          </Typography>
          <Typography variant='caption' color='textSecondary'>
            Analyzuje všechny směny najednou. Nejdříve obsadí směny,
            které mají nejméně dostupných zaměstnanců vzhledem k jejich
            kapacitě (nejmenší „prostor pro chybu"). Zabraňuje situaci,
            kdy snadné směny „ukradnou" zaměstnance těžkým. Zároveň
            vyvažuje hodiny napříč zaměstnanci.
          </Typography>
        </div>
        <div className={classes.card}>
          <Typography variant='body2' className={classes.cardTitle}>
            Greedy
          </Typography>
          <Typography variant='caption' color='textSecondary'>
            Pořadí: Chci → Mohu vzít → Jsem k dispozici. Ignoruje
            „Raději ne" a „Nemohu". Vyplňuje směny v chronologickém
            pořadí bez ohledu na obtížnost obsazení.
          </Typography>
        </div>
        <div className={classes.card}>
          <Typography variant='body2' className={classes.cardTitle}>
            Rovnoměrné rozdělení
          </Typography>
          <Typography variant='caption' color='textSecondary'>
            Minimalizuje rozdíly v naplánovaných hodinách. Zaměstnancům
            s nejméně hodinami jsou dávány přednostní přiřazení (při
            stejné úrovni zájmu). Vyplňuje chronologicky.
          </Typography>
        </div>
      </div>
    </div>

    <Typography
      variant='caption'
      color='textSecondary'
      className={classes.footnote}
    >
      Nastavení je uloženo automaticky v prohlížeči.
    </Typography>
  </SettingsSection>
);

InterestModeSection.propTypes = {
  classes: PropTypes.object.isRequired,
  interestMode: PropTypes.bool,
  // (key) => change handler that stores the switch state under `key`
  toggleHandler: PropTypes.func.isRequired,
};

export default withStyles(styles)(InterestModeSection);
