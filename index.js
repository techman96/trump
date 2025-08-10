// Ensure D3 is loaded globally via the CDN script before this runs.
const parseDateHelper = d3.timeParse('%m/%d/%Y')

let rawData = null // will hold loaded JSON

const state = {
  chartContainer: null,
  container: null,
  options: {
    title: 'Change since Inauguration Day',
    source: 'Source: Dow Jones Market Data analysis of FactSet data',
  },
  data: [],
  svg: null,
  xScale: null,
  yScale: null,
  xAxis: null,
  yAxis: null,
  lineTSI: null,
  lineSP: null,
  margin: { top: 20, right: 10, bottom: 40, left: 30 },
  resizeObserver: null,
  xAxisGroup: null,
  yAxisGroup: null,
  lineTSIPath: null,
  lineSPPath: null,
  tooltip: null,
  focus: null,
  focusTSI: null,
  focusSP: null,
  tooltipLine: null,
  voronoi: null,
  tsiPathCircle: null,
  spPathCircle: null,
  parseDateNew: parseDateHelper,
  chosenDates: [
    parseDateHelper('1/20/2025'),
    parseDateHelper('2/27/2025'),
    parseDateHelper('3/4/2025'),
    parseDateHelper('3/5/2025'),
    parseDateHelper('3/6/2025'),
    parseDateHelper('4/2/2025'),
    parseDateHelper('4/9/2025'),
    parseDateHelper('7/7/2025'),
    parseDateHelper('7/9/2025'),
    parseDateHelper('7/25/2025'),
  ],
  eventBlock: null,
}

function getText() {
  d3.select('#h-title').text(state.options.title)
  d3.select('#h-source').text(state.options.source)
}

state.tooltip = d3
  .select('body')
  .append('div')
  .attr('class', 'tooltip')
  .style('position', 'absolute')
  .style('background-color', 'white')
  .style('border', '1px solid lightgrey')
  .style('color', 'grey')
  .style('padding', '8px')
  .style('border-radius', '4px')
  .style('pointer-events', 'none')
  .style('display', 'none')

function parseData(raw) {
  const parseDate = d3.timeParse('%m/%d/%Y')
  state.data = raw.map((d) => ({
    date: parseDate(d.Date),
    tsi: +d.TSI,
    sp: +d['S&P'],
    post: d.Post,
  }))
  state.data.sort((a, b) => a.date - b.date)
}

function getDimensions() {
  const border = state.chartContainer.node().getBoundingClientRect()
  const { top, right, bottom, left } = state.margin
  return {
    width: border.width - left - right,
    height: border.height - top - bottom,
  }
}

function getSvg(width, height) {
  if (!state.svg) {
    state.chartContainer.selectAll('*').remove()
    const svgElement = state.chartContainer
      .append('svg')
      .attr('width', width + state.margin.left + state.margin.right)
      .attr('height', height + state.margin.top + state.margin.bottom)

    state.svg = svgElement
      .append('g')
      .attr('transform', `translate(${state.margin.left},${state.margin.top})`)

    state.yAxisGroup = state.svg.append('g').attr('class', 'y-axis')

    state.lineTSIPath = state.svg
      .append('path')
      .attr('class', 'line tsi-line')
      .attr('fill', 'none')
      .attr('stroke', '#e8a176')
      .attr('stroke-width', 2)

    state.lineSPPath = state.svg
      .append('path')
      .attr('class', 'line sp-line')
      .attr('fill', 'none')
      .attr('stroke', '#bebebe')
      .attr('stroke-width', 2)

    state.tsiPathCircle = state.svg.append('g').attr('class', 'tsi-circles-group')
    state.spPathCircle = state.svg.append('g').attr('class', 'sp-circles-group')

    state.xAxisGroup = state.svg.append('g').attr('class', 'x-axis')

    state.focus = state.svg.append('g').attr('class', 'focus').style('display', 'none')

    state.tooltipLine = state.focus
      .append('line')
      .attr('class', 'tooltip-line')
      .attr('stroke', 'black')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '3,3')

    state.focusTSI = state.focus
      .append('circle')
      .attr('r', 5)
      .attr('fill', '#e8a176')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)

    state.focusSP = state.focus
      .append('circle')
      .attr('r', 5)
      .attr('fill', '#bebebe')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)

    state.eventBlock = state.svg.append('g').attr('class', 'event-block-group')
  } else {
    state.chartContainer
      .select('svg')
      .attr('width', width + state.margin.left + state.margin.right)
      .attr('height', height + state.margin.top + state.margin.bottom)
  }
}

function getScales(width, height) {
  const x = d3.extent(state.data, (d) => d.date)
  const fullYValues = state.data.flatMap((d) => [d.tsi, d.sp]).filter((d) => !isNaN(d))

  const y = d3.extent(fullYValues)

  state.xScale = d3.scaleTime().domain(x).range([0, width])
  state.yScale = d3.scaleLinear().domain(y).nice().range([height, 0])
}

function getAxis(width, height) {
  state.xAxis = d3.axisBottom(state.xScale).tickFormat((d) => {
    const month = d3.timeFormat('%B')(d)
    if (month === 'January') {
      return 'Jan.'
    } else if (month === 'February') {
      return 'Feb.'
    }
    return month
  })

  state.yAxis = d3.axisLeft(state.yScale)

  state.xAxisGroup.attr('transform', `translate(0,${height + state.margin.top})`).call(state.xAxis)
}

function getLines(width, height) {
  state.lineTSI = d3
    .line()
    .x((d) => state.xScale(d.date))
    .y((d) => state.yScale(d.tsi))

  state.lineSP = d3
    .line()
    .x((d) => state.xScale(d.date))
    .y((d) => state.yScale(d.sp))

  state.lineTSIPath.datum(state.data).attr('d', state.lineTSI)

  state.lineSPPath.datum(state.data).attr('d', state.lineSP)

  const filteredTsiData = state.data.filter((d) =>
    state.chosenDates.some((chosenDate) => chosenDate.getTime() === d.date.getTime())
  )

  const filteredSpData = state.data.filter((d) =>
    state.chosenDates.some((chosenDate) => chosenDate.getTime() === d.date.getTime())
  )

  state.tsiPathCircle
    .selectAll('.tsi-point-circle')
    .data(filteredTsiData)
    .join('circle')
    .attr('class', 'tsi-point-circle')
    .attr('r', 4)
    .attr('cx', (d) => state.xScale(d.date))
    .attr('cy', (d) => state.yScale(d.tsi))
    .attr('fill', '#e8a176')
    .attr('stroke', 'white')
    .attr('stroke-width', 1)

  state.spPathCircle
    .selectAll('.sp-point-circle')
    .data(filteredSpData)
    .join('circle')
    .attr('class', 'sp-point-circle')
    .attr('r', 4)
    .attr('cx', (d) => state.xScale(d.date))
    .attr('cy', (d) => state.yScale(d.sp))
    .attr('fill', '#bebebe')
    .attr('stroke', 'white')
    .attr('stroke-width', 1)

  state.eventBlock
    .selectAll('.event-block-marker')
    .data(state.chosenDates)
    .join('rect')
    .attr('class', 'event-block-marker')
    .attr('x', (d, i) => {
      if (i === 0) {
        return 0
      }
      const prevDateX = state.xScale(state.chosenDates[i - 1])
      const currentDateX = state.xScale(d)
      return (prevDateX + currentDateX) / 2
    })
    .attr('y', 0)
    .attr('width', (d, i) => {
      if (i === 0) {
        const currentDateX = state.xScale(d)
        const nextDateX = state.xScale(state.chosenDates[i + 1])
        return (currentDateX + nextDateX) / 2
      } else if (i === state.chosenDates.length - 1) {
        const prevDateX = state.xScale(state.chosenDates[i - 1])
        const currentDateX = state.xScale(d)
        return width - (prevDateX + currentDateX) / 2
      } else {
        const prevDateX = state.xScale(state.chosenDates[i - 1])
        const currentDateX = state.xScale(d)
        const nextDateX = state.xScale(state.chosenDates[i + 1])
        return (currentDateX + nextDateX) / 2 - (prevDateX + currentDateX) / 2
      }
    })
    .attr('height', height + state.margin.top)
    .attr('fill', 'none')
    .style('stroke-width', 1)
    .style('stroke', 'none')
}

function drawNewYAxis(width, height) {
  const yValues = [-25, -20, -15, -10, -5, 0, 5]
  state.svg
    .selectAll('.y-label')
    .data(yValues)
    .join('text')
    .attr('class', 'y-label')
    .attr('x', -32)
    .attr('y', (d) => state.yScale(d))
    .attr('fill', '#333')
    .text((d) => (d === 5 ? `${d}%` : `${d}`))
    .style('font-family', 'Retina Narrow')
    .style('font-size', '13px')
    .style('font-weight', '300')
    .style('text-anchor', 'end')
    .attr('transform', (d) =>
      d === yValues[yValues.length - 1] ? 'translate(26, -4)' : 'translate(20, -4)'
    )
}

function drawYLines(width) {
  const yValues = [-25, -20, -15, -10, -5, 0, 5]
  state.yAxisGroup
    .selectAll('.y-line')
    .data(yValues)
    .join('line')
    .attr('class', 'y-line')
    .attr('x1', 0)
    .attr('x2', width + state.margin.left)
    .attr('y1', (d) => state.yScale(d))
    .attr('y2', (d) => state.yScale(d))
    .attr('stroke', '#ddd')
    .attr('stroke-width', 1)
    .attr('transform', 'translate(' + -state.margin.left + ',0)')
    .style('stroke', function (d) {
      if (d === 0) {
        return '#333333'
      } else {
        return '#e2e3e4'
      }
    })
}

function addVoronoiTooltipInteraction(width, height) {
  const formatPercent = d3.format('.1f')

  const formatDate = (d) => {
    const monthFull = d3.timeFormat('%B')(d)
    const dayYear = d3.timeFormat('%-d, %Y')(d)

    if (monthFull === 'January') {
      return `Jan. ${dayYear}`
    } else if (monthFull === 'February') {
      return `Feb. ${dayYear}`
    } else {
      return `${monthFull} ${dayYear}`
    }
  }

  const tooltipMaxWidth = Math.max(50, width / 2)
  state.tooltip.style('max-width', `${tooltipMaxWidth}px`)

  state.svg.selectAll('.voronoi-group').remove()

  state.eventBlock
    .selectAll('.event-block-marker')
    .data(state.chosenDates)
    .attr('pointer-events', 'all')
    .on('mouseover', function (event, d_date) {
      const fullDataEntry = state.data.find((entry) => entry.date.getTime() === d_date.getTime())

      if (fullDataEntry) {
        state.focus.style('display', null)
        state.tooltip.style('display', 'block')

        state.tooltipLine
          .transition()
          .duration(300)
          .attr('x1', state.xScale(fullDataEntry.date))
          .attr('y1', 0)
          .attr('x2', state.xScale(fullDataEntry.date))
          .attr('y2', height)

        state.focusTSI
          .attr('cx', state.xScale(fullDataEntry.date))
          .attr('cy', state.yScale(fullDataEntry.tsi))

        state.focusSP
          .attr('cx', state.xScale(fullDataEntry.date))
          .attr('cy', state.yScale(fullDataEntry.sp))

        state.tooltip.html(`
                    <strong></strong> ${formatDate(fullDataEntry.date)}<br/>
                    <div style="margin: 3px 0;">
                        <span></span> ${fullDataEntry.post}
                    </div>
                `)

        const chartContainerRect = state.chartContainer.node().getBoundingClientRect()
        const tooltipRect = state.tooltip.node().getBoundingClientRect()

        const dataPointPageX =
          chartContainerRect.left + state.margin.left + state.xScale(fullDataEntry.date)
        const dataPointPageY_TSI =
          chartContainerRect.top + state.margin.top + state.yScale(fullDataEntry.tsi)
        const dataPointPageY_SP =
          chartContainerRect.top + state.margin.top + state.yScale(fullDataEntry.sp)

        let tooltipX = dataPointPageX + 10
        let tooltipY = dataPointPageY_TSI - 28

        const padding = 10

        if (tooltipX + tooltipRect.width + padding > chartContainerRect.right) {
          tooltipX = dataPointPageX - tooltipRect.width - 10
        }

        if (tooltipX - padding < chartContainerRect.left) {
          tooltipX = dataPointPageX + 10
        }
        if (tooltipY + tooltipRect.height + padding > chartContainerRect.bottom) {
          tooltipY = dataPointPageY_TSI - tooltipRect.height - 10
        }
        if (tooltipY - padding < chartContainerRect.top) {
          tooltipY = dataPointPageY_TSI + 10
        }

        if (tooltipX < padding) tooltipX = padding
        if (tooltipY < padding) tooltipY = padding
        if (tooltipX + tooltipRect.width > window.innerWidth - padding)
          tooltipX = window.innerWidth - tooltipRect.width - padding
        if (tooltipY + tooltipRect.height > window.innerHeight - padding)
          tooltipY = window.innerHeight - tooltipRect.height - padding

        state.tooltip.style('left', tooltipX + 'px').style('top', tooltipY + 'px')
      }
    })
    .on('mouseout', function () {
      state.focus.style('display', 'none')
      state.tooltip.style('display', 'none')
    })
}

function render() {
  const { width, height } = getDimensions()
  getSvg(width, height)
  getScales(width, height)
  getAxis(width, height)
  drawYLines(width)
  drawNewYAxis(width, height)
  getLines(width, height)
  addVoronoiTooltipInteraction(width, height)
}

function watchResize() {
  if (!state.resizeObserver) {
    let resizeTimeout
    state.resizeObserver = new ResizeObserver(() => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(() => render(), 100)
    })
  }

  if (state.container.node()) {
    state.resizeObserver.observe(state.container.node())
  }
}

function init() {
  state.chartContainer = d3.select('#h-chart-container')
  state.container = d3.select('#h-container')

  getText()
  parseData(rawData)
  render()
  watchResize()
}
// Load data then initialize
d3.json('data.json')
  .then((data) => {
    rawData = data
    init()
  })
  .catch((err) => console.error('Failed to load data.json:', err))
