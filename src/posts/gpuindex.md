# Valuing GPU Collateral from Open Rental Data

GPUs are increasingly used as collateral: a company borrows to buy them, and the lender's protection if the loan fails is the hardware itself. That raises a narrow question I wanted to work through properly. Using only public rental listings, how much can one say about what a GPU is worth, and which assumptions does the answer depend on?

The short version: the observed price matters less than I expected. Under a simple income model, the value of an H100 is dominated by two quantities that no price index measures, namely how quickly rents decline and how often the machine is actually rented. The discount rate, which I expected to matter considerably, has almost no effect. And because operating costs are fixed, value responds to price with an elasticity of about 1.4, so the choice of reference price matters more than the gap between prices suggests.

The code is a small, dependency-free Python project, [gpuindex](https://github.com/jzdzilowska/gpuindex). What follows describes the data, the model and the results, roughly in that order.

## 1. What already exists

Two daily H100 rental indexes are published on Bloomberg. Ornn's is built from executed trades and Silicon Data's from a weighted average across GPU cloud providers. On 18 December they read [$2.52 and $3.19 per GPU-hour](https://blog.barrack.ai/gpu-rental-price-indexes-ornn-silicon-data-december-2026/) respectively, about 27% apart. American Compute publishes [residual-value ranges](https://www.amcompute.com/gpu-resale-index/residual-value/h100) intended for lenders, and several open-source projects, such as [United-Compute's tracker](https://github.com/United-Compute/gpu-price-tracker), record rental prices daily.

None of this is new, then. What I wanted was the full chain in one place, from raw listings to a collateral value, with each assumption explicit, so that the sensitivity of the answer could be examined directly.

## 2. Data

The source is Vast.ai, a marketplace on which independent hosts list GPUs for hourly rent. Once a day, every rentable offer is recorded and converted to dollars per GPU-hour, since one listing may be a machine with several GPUs. (The API silently truncates responses at around 64 offers, so queries are bisected by price until each slice is complete. For the RTX 4090 this recovers 360 offers rather than 64.)

These are asking prices, not completed transactions, and that distinction runs through everything below.

For each GPU model the index is a weighted median, with each offer weighted by its number of GPUs. Two choices are worth stating. A median rather than a mean, because marketplace listings include outliers (on 26 December, an RTX 4090 at $13.33/hr against a typical $0.47). And weighting by GPUs rather than listings, because the object of interest is the price of a GPU-hour, not of a listing: with two single-GPU offers at $1 and one eight-GPU offer at $3, the median listing is $1 but the median GPU is $3. The quantile is taken without interpolation, so each published value is a price that some actual offer asked.

```
model         median     p25     p75   GPUs  offers
B300            8.75    8.75    9.95    221      59
B200            7.81    7.50    8.24    110      30
H200 NVL        3.80    3.53    4.40    148      61
H100 SXM        2.00    2.00    3.14     32      15
A100 SXM4       0.93    0.53    1.33    193      77
RTX 4090        0.47    0.43    0.53    927     360
```

(26 December, USD per GPU-hour; trimmed. p25 and p75 are the 25th and 75th percentiles. Sample sizes differ considerably: the H100 SXM figure rests on 32 GPUs, the RTX 4090 figure on 927.)

## 3. Model

The value of a GPU is taken to be the discounted rent its owner keeps over a fixed horizon:

```
V = Σ  h · max(0, u · p · (1 − d)^m − c) / (1 + r)^(m/12),   summed over months m = 1 … H

p   current rental price, USD per GPU-hour (the index value)
d   monthly rate at which rents decline
u   utilisation: the share of hours the GPU is actually rented
c   operating cost per hour (power, hosting), paid whether rented or not
r   annual discount rate
h   hours per month (730)
H   horizon in months
```

Two features deserve comment. First, the max(0, ·): an owner can switch off a machine that costs more to run than it earns, so a month contributes nothing rather than a loss. This is a small real option. At a 3% monthly decline (with the baseline values below) it never binds within three years. At 5% it binds from month 34, close to the maturity of a three-year loan, which is where a lender would care about it. Second, no residual or scrap value is included, which makes the estimate conservative.

All of u, c, r and H are required inputs with no defaults. They are the parameters a borrower and a lender would dispute, and silent defaults would lend the output a precision it does not have. The decline rate d can be estimated from the index history: since depreciation is multiplicative, log price is regressed on time and the slope converted to a monthly rate. The estimator declines to run with fewer than 14 daily observations spanning 28 days.

As a baseline, I take p = $2.00, d = 3%, u = 70%, c = $0.25, r = 12% and H = 36 months. These values are illustrative rather than estimated. They give V ≈ $13,592. For a sense of scale, the first month alone is worth about $801: rent of $1.94 at 70% utilisation yields $1.36 per hour, less $0.25 of cost, times 730 hours, discounted by one month.

## 4. Sensitivity

Varying one input at a time around the baseline:

```
input                  low      high     change in V (low / high)
monthly decline d      5%       1%       −34%  /  +52%
utilisation u          50%      90%      −40%  /  +40%
operating cost c       $0.35    $0.15    −16%  /  +16%
horizon H              24 mo    48 mo    −15%  /   +6%
discount rate r        16%      8%        −4%  /   +4%
```

The discount rate is nearly irrelevant: doubling it from 8% to 16% changes V by about 8% in total. The reason is the shape of the cash flows. At 3% a month, rent halves in under two years, so most of the value accrues early, before discounting has much effect. The horizon row is consistent with this: extending from 36 to 48 months adds only 6%.

The two inputs that dominate, d and u, each move V by 40 to 50%. Neither is observable in a price index. An index records today's rent; it says nothing about how rent will evolve or how many hours of it will actually be sold. This seems to me the main result. The quantity that is easiest to measure is not the one the valuation depends on most.

## 5. Choice of reference price

Because c is fixed per hour while revenue scales with p, V responds more than proportionally to price. In the first month, the owner keeps $1.11 per hour; a 10% increase in rent raises this to $1.24, or 12%. The effect grows in later months as rent approaches the cost line, and over the full model the elasticity of V with respect to p is about 1.4. This is ordinary operating leverage.

Holding everything else at baseline and varying only the reference price:

```
source                               p (USD/hr)    V
Vast.ai median ask (26 and 28 Dec)       2.00      $13,592
Ornn, executed trades (18 Dec)           2.52      $18,568
Silicon Data, provider average (18 Dec)  3.19      $24,978
```

The three sources describe different parts of the market on different days, so their disagreement is not an error in any of them. The consequence is still notable. The two Bloomberg indexes differ by 27% in price and 35% in implied value, and moving from marketplace asks to the higher index nearly doubles V. The choice of reference price is, in effect, a substantive credit assumption, and it is made before any modelling begins.

## 6. Limitations

- **Asks, not trades.** Listed prices may sit above what actually clears, particularly for idle supply.
- **One venue.** Vast.ai is a specific segment of the market: independent hosts, short rentals.
- **Utilisation is assumed.** It is the largest lever in the model and the least grounded input. Vast.ai reports whether each offer is currently rented, so a time series of that flag could provide a rough empirical estimate. That is the next piece of work.
- **Short history.** The series began on 26 December. The decline rate cannot yet be estimated, and will not be meaningful for some months.

The collector runs daily and the data are committed to the [repository](https://github.com/jzdzilowska/gpuindex). Once enough history has accumulated, d can be estimated rather than assumed, which, given section 4, is the estimate I would most like to have.
