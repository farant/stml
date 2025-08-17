#!/usr/bin/env bun
// @bun
import { createRequire } from "node:module";
var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __toESM = (mod, isNodeMode, target) => {
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  for (let key of __getOwnPropNames(mod))
    if (!__hasOwnProp.call(to, key))
      __defProp(to, key, {
        get: () => mod[key],
        enumerable: true
      });
  return to;
};
var __moduleCache = /* @__PURE__ */ new WeakMap;
var __toCommonJS = (from) => {
  var entry = __moduleCache.get(from), desc;
  if (entry)
    return entry;
  entry = __defProp({}, "__esModule", { value: true });
  if (from && typeof from === "object" || typeof from === "function")
    __getOwnPropNames(from).map((key) => !__hasOwnProp.call(entry, key) && __defProp(entry, key, {
      get: () => from[key],
      enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
    }));
  __moduleCache.set(from, entry);
  return entry;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: (newValue) => all[name] = () => newValue
    });
};
var __esm = (fn, res) => () => (fn && (res = fn(fn = 0)), res);
var __require = /* @__PURE__ */ createRequire(import.meta.url);

// ../node_modules/commander/lib/error.js
var require_error = __commonJS((exports) => {
  class CommanderError extends Error {
    constructor(exitCode, code, message) {
      super(message);
      Error.captureStackTrace(this, this.constructor);
      this.name = this.constructor.name;
      this.code = code;
      this.exitCode = exitCode;
      this.nestedError = undefined;
    }
  }

  class InvalidArgumentError extends CommanderError {
    constructor(message) {
      super(1, "commander.invalidArgument", message);
      Error.captureStackTrace(this, this.constructor);
      this.name = this.constructor.name;
    }
  }
  exports.CommanderError = CommanderError;
  exports.InvalidArgumentError = InvalidArgumentError;
});

// ../node_modules/commander/lib/argument.js
var require_argument = __commonJS((exports) => {
  var { InvalidArgumentError } = require_error();

  class Argument {
    constructor(name, description) {
      this.description = description || "";
      this.variadic = false;
      this.parseArg = undefined;
      this.defaultValue = undefined;
      this.defaultValueDescription = undefined;
      this.argChoices = undefined;
      switch (name[0]) {
        case "<":
          this.required = true;
          this._name = name.slice(1, -1);
          break;
        case "[":
          this.required = false;
          this._name = name.slice(1, -1);
          break;
        default:
          this.required = true;
          this._name = name;
          break;
      }
      if (this._name.length > 3 && this._name.slice(-3) === "...") {
        this.variadic = true;
        this._name = this._name.slice(0, -3);
      }
    }
    name() {
      return this._name;
    }
    _concatValue(value, previous) {
      if (previous === this.defaultValue || !Array.isArray(previous)) {
        return [value];
      }
      return previous.concat(value);
    }
    default(value, description) {
      this.defaultValue = value;
      this.defaultValueDescription = description;
      return this;
    }
    argParser(fn) {
      this.parseArg = fn;
      return this;
    }
    choices(values) {
      this.argChoices = values.slice();
      this.parseArg = (arg, previous) => {
        if (!this.argChoices.includes(arg)) {
          throw new InvalidArgumentError(`Allowed choices are ${this.argChoices.join(", ")}.`);
        }
        if (this.variadic) {
          return this._concatValue(arg, previous);
        }
        return arg;
      };
      return this;
    }
    argRequired() {
      this.required = true;
      return this;
    }
    argOptional() {
      this.required = false;
      return this;
    }
  }
  function humanReadableArgName(arg) {
    const nameOutput = arg.name() + (arg.variadic === true ? "..." : "");
    return arg.required ? "<" + nameOutput + ">" : "[" + nameOutput + "]";
  }
  exports.Argument = Argument;
  exports.humanReadableArgName = humanReadableArgName;
});

// ../node_modules/commander/lib/help.js
var require_help = __commonJS((exports) => {
  var { humanReadableArgName } = require_argument();

  class Help {
    constructor() {
      this.helpWidth = undefined;
      this.minWidthToWrap = 40;
      this.sortSubcommands = false;
      this.sortOptions = false;
      this.showGlobalOptions = false;
    }
    prepareContext(contextOptions) {
      this.helpWidth = this.helpWidth ?? contextOptions.helpWidth ?? 80;
    }
    visibleCommands(cmd) {
      const visibleCommands = cmd.commands.filter((cmd2) => !cmd2._hidden);
      const helpCommand = cmd._getHelpCommand();
      if (helpCommand && !helpCommand._hidden) {
        visibleCommands.push(helpCommand);
      }
      if (this.sortSubcommands) {
        visibleCommands.sort((a, b) => {
          return a.name().localeCompare(b.name());
        });
      }
      return visibleCommands;
    }
    compareOptions(a, b) {
      const getSortKey = (option) => {
        return option.short ? option.short.replace(/^-/, "") : option.long.replace(/^--/, "");
      };
      return getSortKey(a).localeCompare(getSortKey(b));
    }
    visibleOptions(cmd) {
      const visibleOptions = cmd.options.filter((option) => !option.hidden);
      const helpOption = cmd._getHelpOption();
      if (helpOption && !helpOption.hidden) {
        const removeShort = helpOption.short && cmd._findOption(helpOption.short);
        const removeLong = helpOption.long && cmd._findOption(helpOption.long);
        if (!removeShort && !removeLong) {
          visibleOptions.push(helpOption);
        } else if (helpOption.long && !removeLong) {
          visibleOptions.push(cmd.createOption(helpOption.long, helpOption.description));
        } else if (helpOption.short && !removeShort) {
          visibleOptions.push(cmd.createOption(helpOption.short, helpOption.description));
        }
      }
      if (this.sortOptions) {
        visibleOptions.sort(this.compareOptions);
      }
      return visibleOptions;
    }
    visibleGlobalOptions(cmd) {
      if (!this.showGlobalOptions)
        return [];
      const globalOptions = [];
      for (let ancestorCmd = cmd.parent;ancestorCmd; ancestorCmd = ancestorCmd.parent) {
        const visibleOptions = ancestorCmd.options.filter((option) => !option.hidden);
        globalOptions.push(...visibleOptions);
      }
      if (this.sortOptions) {
        globalOptions.sort(this.compareOptions);
      }
      return globalOptions;
    }
    visibleArguments(cmd) {
      if (cmd._argsDescription) {
        cmd.registeredArguments.forEach((argument) => {
          argument.description = argument.description || cmd._argsDescription[argument.name()] || "";
        });
      }
      if (cmd.registeredArguments.find((argument) => argument.description)) {
        return cmd.registeredArguments;
      }
      return [];
    }
    subcommandTerm(cmd) {
      const args = cmd.registeredArguments.map((arg) => humanReadableArgName(arg)).join(" ");
      return cmd._name + (cmd._aliases[0] ? "|" + cmd._aliases[0] : "") + (cmd.options.length ? " [options]" : "") + (args ? " " + args : "");
    }
    optionTerm(option) {
      return option.flags;
    }
    argumentTerm(argument) {
      return argument.name();
    }
    longestSubcommandTermLength(cmd, helper) {
      return helper.visibleCommands(cmd).reduce((max, command) => {
        return Math.max(max, this.displayWidth(helper.styleSubcommandTerm(helper.subcommandTerm(command))));
      }, 0);
    }
    longestOptionTermLength(cmd, helper) {
      return helper.visibleOptions(cmd).reduce((max, option) => {
        return Math.max(max, this.displayWidth(helper.styleOptionTerm(helper.optionTerm(option))));
      }, 0);
    }
    longestGlobalOptionTermLength(cmd, helper) {
      return helper.visibleGlobalOptions(cmd).reduce((max, option) => {
        return Math.max(max, this.displayWidth(helper.styleOptionTerm(helper.optionTerm(option))));
      }, 0);
    }
    longestArgumentTermLength(cmd, helper) {
      return helper.visibleArguments(cmd).reduce((max, argument) => {
        return Math.max(max, this.displayWidth(helper.styleArgumentTerm(helper.argumentTerm(argument))));
      }, 0);
    }
    commandUsage(cmd) {
      let cmdName = cmd._name;
      if (cmd._aliases[0]) {
        cmdName = cmdName + "|" + cmd._aliases[0];
      }
      let ancestorCmdNames = "";
      for (let ancestorCmd = cmd.parent;ancestorCmd; ancestorCmd = ancestorCmd.parent) {
        ancestorCmdNames = ancestorCmd.name() + " " + ancestorCmdNames;
      }
      return ancestorCmdNames + cmdName + " " + cmd.usage();
    }
    commandDescription(cmd) {
      return cmd.description();
    }
    subcommandDescription(cmd) {
      return cmd.summary() || cmd.description();
    }
    optionDescription(option) {
      const extraInfo = [];
      if (option.argChoices) {
        extraInfo.push(`choices: ${option.argChoices.map((choice) => JSON.stringify(choice)).join(", ")}`);
      }
      if (option.defaultValue !== undefined) {
        const showDefault = option.required || option.optional || option.isBoolean() && typeof option.defaultValue === "boolean";
        if (showDefault) {
          extraInfo.push(`default: ${option.defaultValueDescription || JSON.stringify(option.defaultValue)}`);
        }
      }
      if (option.presetArg !== undefined && option.optional) {
        extraInfo.push(`preset: ${JSON.stringify(option.presetArg)}`);
      }
      if (option.envVar !== undefined) {
        extraInfo.push(`env: ${option.envVar}`);
      }
      if (extraInfo.length > 0) {
        const extraDescription = `(${extraInfo.join(", ")})`;
        if (option.description) {
          return `${option.description} ${extraDescription}`;
        }
        return extraDescription;
      }
      return option.description;
    }
    argumentDescription(argument) {
      const extraInfo = [];
      if (argument.argChoices) {
        extraInfo.push(`choices: ${argument.argChoices.map((choice) => JSON.stringify(choice)).join(", ")}`);
      }
      if (argument.defaultValue !== undefined) {
        extraInfo.push(`default: ${argument.defaultValueDescription || JSON.stringify(argument.defaultValue)}`);
      }
      if (extraInfo.length > 0) {
        const extraDescription = `(${extraInfo.join(", ")})`;
        if (argument.description) {
          return `${argument.description} ${extraDescription}`;
        }
        return extraDescription;
      }
      return argument.description;
    }
    formatItemList(heading, items, helper) {
      if (items.length === 0)
        return [];
      return [helper.styleTitle(heading), ...items, ""];
    }
    groupItems(unsortedItems, visibleItems, getGroup) {
      const result = new Map;
      unsortedItems.forEach((item) => {
        const group = getGroup(item);
        if (!result.has(group))
          result.set(group, []);
      });
      visibleItems.forEach((item) => {
        const group = getGroup(item);
        if (!result.has(group)) {
          result.set(group, []);
        }
        result.get(group).push(item);
      });
      return result;
    }
    formatHelp(cmd, helper) {
      const termWidth = helper.padWidth(cmd, helper);
      const helpWidth = helper.helpWidth ?? 80;
      function callFormatItem(term, description) {
        return helper.formatItem(term, termWidth, description, helper);
      }
      let output = [
        `${helper.styleTitle("Usage:")} ${helper.styleUsage(helper.commandUsage(cmd))}`,
        ""
      ];
      const commandDescription = helper.commandDescription(cmd);
      if (commandDescription.length > 0) {
        output = output.concat([
          helper.boxWrap(helper.styleCommandDescription(commandDescription), helpWidth),
          ""
        ]);
      }
      const argumentList = helper.visibleArguments(cmd).map((argument) => {
        return callFormatItem(helper.styleArgumentTerm(helper.argumentTerm(argument)), helper.styleArgumentDescription(helper.argumentDescription(argument)));
      });
      output = output.concat(this.formatItemList("Arguments:", argumentList, helper));
      const optionGroups = this.groupItems(cmd.options, helper.visibleOptions(cmd), (option) => option.helpGroupHeading ?? "Options:");
      optionGroups.forEach((options, group) => {
        const optionList = options.map((option) => {
          return callFormatItem(helper.styleOptionTerm(helper.optionTerm(option)), helper.styleOptionDescription(helper.optionDescription(option)));
        });
        output = output.concat(this.formatItemList(group, optionList, helper));
      });
      if (helper.showGlobalOptions) {
        const globalOptionList = helper.visibleGlobalOptions(cmd).map((option) => {
          return callFormatItem(helper.styleOptionTerm(helper.optionTerm(option)), helper.styleOptionDescription(helper.optionDescription(option)));
        });
        output = output.concat(this.formatItemList("Global Options:", globalOptionList, helper));
      }
      const commandGroups = this.groupItems(cmd.commands, helper.visibleCommands(cmd), (sub) => sub.helpGroup() || "Commands:");
      commandGroups.forEach((commands, group) => {
        const commandList = commands.map((sub) => {
          return callFormatItem(helper.styleSubcommandTerm(helper.subcommandTerm(sub)), helper.styleSubcommandDescription(helper.subcommandDescription(sub)));
        });
        output = output.concat(this.formatItemList(group, commandList, helper));
      });
      return output.join(`
`);
    }
    displayWidth(str) {
      return stripColor(str).length;
    }
    styleTitle(str) {
      return str;
    }
    styleUsage(str) {
      return str.split(" ").map((word) => {
        if (word === "[options]")
          return this.styleOptionText(word);
        if (word === "[command]")
          return this.styleSubcommandText(word);
        if (word[0] === "[" || word[0] === "<")
          return this.styleArgumentText(word);
        return this.styleCommandText(word);
      }).join(" ");
    }
    styleCommandDescription(str) {
      return this.styleDescriptionText(str);
    }
    styleOptionDescription(str) {
      return this.styleDescriptionText(str);
    }
    styleSubcommandDescription(str) {
      return this.styleDescriptionText(str);
    }
    styleArgumentDescription(str) {
      return this.styleDescriptionText(str);
    }
    styleDescriptionText(str) {
      return str;
    }
    styleOptionTerm(str) {
      return this.styleOptionText(str);
    }
    styleSubcommandTerm(str) {
      return str.split(" ").map((word) => {
        if (word === "[options]")
          return this.styleOptionText(word);
        if (word[0] === "[" || word[0] === "<")
          return this.styleArgumentText(word);
        return this.styleSubcommandText(word);
      }).join(" ");
    }
    styleArgumentTerm(str) {
      return this.styleArgumentText(str);
    }
    styleOptionText(str) {
      return str;
    }
    styleArgumentText(str) {
      return str;
    }
    styleSubcommandText(str) {
      return str;
    }
    styleCommandText(str) {
      return str;
    }
    padWidth(cmd, helper) {
      return Math.max(helper.longestOptionTermLength(cmd, helper), helper.longestGlobalOptionTermLength(cmd, helper), helper.longestSubcommandTermLength(cmd, helper), helper.longestArgumentTermLength(cmd, helper));
    }
    preformatted(str) {
      return /\n[^\S\r\n]/.test(str);
    }
    formatItem(term, termWidth, description, helper) {
      const itemIndent = 2;
      const itemIndentStr = " ".repeat(itemIndent);
      if (!description)
        return itemIndentStr + term;
      const paddedTerm = term.padEnd(termWidth + term.length - helper.displayWidth(term));
      const spacerWidth = 2;
      const helpWidth = this.helpWidth ?? 80;
      const remainingWidth = helpWidth - termWidth - spacerWidth - itemIndent;
      let formattedDescription;
      if (remainingWidth < this.minWidthToWrap || helper.preformatted(description)) {
        formattedDescription = description;
      } else {
        const wrappedDescription = helper.boxWrap(description, remainingWidth);
        formattedDescription = wrappedDescription.replace(/\n/g, `
` + " ".repeat(termWidth + spacerWidth));
      }
      return itemIndentStr + paddedTerm + " ".repeat(spacerWidth) + formattedDescription.replace(/\n/g, `
${itemIndentStr}`);
    }
    boxWrap(str, width) {
      if (width < this.minWidthToWrap)
        return str;
      const rawLines = str.split(/\r\n|\n/);
      const chunkPattern = /[\s]*[^\s]+/g;
      const wrappedLines = [];
      rawLines.forEach((line) => {
        const chunks = line.match(chunkPattern);
        if (chunks === null) {
          wrappedLines.push("");
          return;
        }
        let sumChunks = [chunks.shift()];
        let sumWidth = this.displayWidth(sumChunks[0]);
        chunks.forEach((chunk) => {
          const visibleWidth = this.displayWidth(chunk);
          if (sumWidth + visibleWidth <= width) {
            sumChunks.push(chunk);
            sumWidth += visibleWidth;
            return;
          }
          wrappedLines.push(sumChunks.join(""));
          const nextChunk = chunk.trimStart();
          sumChunks = [nextChunk];
          sumWidth = this.displayWidth(nextChunk);
        });
        wrappedLines.push(sumChunks.join(""));
      });
      return wrappedLines.join(`
`);
    }
  }
  function stripColor(str) {
    const sgrPattern = /\x1b\[\d*(;\d*)*m/g;
    return str.replace(sgrPattern, "");
  }
  exports.Help = Help;
  exports.stripColor = stripColor;
});

// ../node_modules/commander/lib/option.js
var require_option = __commonJS((exports) => {
  var { InvalidArgumentError } = require_error();

  class Option {
    constructor(flags, description) {
      this.flags = flags;
      this.description = description || "";
      this.required = flags.includes("<");
      this.optional = flags.includes("[");
      this.variadic = /\w\.\.\.[>\]]$/.test(flags);
      this.mandatory = false;
      const optionFlags = splitOptionFlags(flags);
      this.short = optionFlags.shortFlag;
      this.long = optionFlags.longFlag;
      this.negate = false;
      if (this.long) {
        this.negate = this.long.startsWith("--no-");
      }
      this.defaultValue = undefined;
      this.defaultValueDescription = undefined;
      this.presetArg = undefined;
      this.envVar = undefined;
      this.parseArg = undefined;
      this.hidden = false;
      this.argChoices = undefined;
      this.conflictsWith = [];
      this.implied = undefined;
      this.helpGroupHeading = undefined;
    }
    default(value, description) {
      this.defaultValue = value;
      this.defaultValueDescription = description;
      return this;
    }
    preset(arg) {
      this.presetArg = arg;
      return this;
    }
    conflicts(names) {
      this.conflictsWith = this.conflictsWith.concat(names);
      return this;
    }
    implies(impliedOptionValues) {
      let newImplied = impliedOptionValues;
      if (typeof impliedOptionValues === "string") {
        newImplied = { [impliedOptionValues]: true };
      }
      this.implied = Object.assign(this.implied || {}, newImplied);
      return this;
    }
    env(name) {
      this.envVar = name;
      return this;
    }
    argParser(fn) {
      this.parseArg = fn;
      return this;
    }
    makeOptionMandatory(mandatory = true) {
      this.mandatory = !!mandatory;
      return this;
    }
    hideHelp(hide = true) {
      this.hidden = !!hide;
      return this;
    }
    _concatValue(value, previous) {
      if (previous === this.defaultValue || !Array.isArray(previous)) {
        return [value];
      }
      return previous.concat(value);
    }
    choices(values) {
      this.argChoices = values.slice();
      this.parseArg = (arg, previous) => {
        if (!this.argChoices.includes(arg)) {
          throw new InvalidArgumentError(`Allowed choices are ${this.argChoices.join(", ")}.`);
        }
        if (this.variadic) {
          return this._concatValue(arg, previous);
        }
        return arg;
      };
      return this;
    }
    name() {
      if (this.long) {
        return this.long.replace(/^--/, "");
      }
      return this.short.replace(/^-/, "");
    }
    attributeName() {
      if (this.negate) {
        return camelcase(this.name().replace(/^no-/, ""));
      }
      return camelcase(this.name());
    }
    helpGroup(heading) {
      this.helpGroupHeading = heading;
      return this;
    }
    is(arg) {
      return this.short === arg || this.long === arg;
    }
    isBoolean() {
      return !this.required && !this.optional && !this.negate;
    }
  }

  class DualOptions {
    constructor(options) {
      this.positiveOptions = new Map;
      this.negativeOptions = new Map;
      this.dualOptions = new Set;
      options.forEach((option) => {
        if (option.negate) {
          this.negativeOptions.set(option.attributeName(), option);
        } else {
          this.positiveOptions.set(option.attributeName(), option);
        }
      });
      this.negativeOptions.forEach((value, key) => {
        if (this.positiveOptions.has(key)) {
          this.dualOptions.add(key);
        }
      });
    }
    valueFromOption(value, option) {
      const optionKey = option.attributeName();
      if (!this.dualOptions.has(optionKey))
        return true;
      const preset = this.negativeOptions.get(optionKey).presetArg;
      const negativeValue = preset !== undefined ? preset : false;
      return option.negate === (negativeValue === value);
    }
  }
  function camelcase(str) {
    return str.split("-").reduce((str2, word) => {
      return str2 + word[0].toUpperCase() + word.slice(1);
    });
  }
  function splitOptionFlags(flags) {
    let shortFlag;
    let longFlag;
    const shortFlagExp = /^-[^-]$/;
    const longFlagExp = /^--[^-]/;
    const flagParts = flags.split(/[ |,]+/).concat("guard");
    if (shortFlagExp.test(flagParts[0]))
      shortFlag = flagParts.shift();
    if (longFlagExp.test(flagParts[0]))
      longFlag = flagParts.shift();
    if (!shortFlag && shortFlagExp.test(flagParts[0]))
      shortFlag = flagParts.shift();
    if (!shortFlag && longFlagExp.test(flagParts[0])) {
      shortFlag = longFlag;
      longFlag = flagParts.shift();
    }
    if (flagParts[0].startsWith("-")) {
      const unsupportedFlag = flagParts[0];
      const baseError = `option creation failed due to '${unsupportedFlag}' in option flags '${flags}'`;
      if (/^-[^-][^-]/.test(unsupportedFlag))
        throw new Error(`${baseError}
- a short flag is a single dash and a single character
  - either use a single dash and a single character (for a short flag)
  - or use a double dash for a long option (and can have two, like '--ws, --workspace')`);
      if (shortFlagExp.test(unsupportedFlag))
        throw new Error(`${baseError}
- too many short flags`);
      if (longFlagExp.test(unsupportedFlag))
        throw new Error(`${baseError}
- too many long flags`);
      throw new Error(`${baseError}
- unrecognised flag format`);
    }
    if (shortFlag === undefined && longFlag === undefined)
      throw new Error(`option creation failed due to no flags found in '${flags}'.`);
    return { shortFlag, longFlag };
  }
  exports.Option = Option;
  exports.DualOptions = DualOptions;
});

// ../node_modules/commander/lib/suggestSimilar.js
var require_suggestSimilar = __commonJS((exports) => {
  var maxDistance = 3;
  function editDistance(a, b) {
    if (Math.abs(a.length - b.length) > maxDistance)
      return Math.max(a.length, b.length);
    const d = [];
    for (let i = 0;i <= a.length; i++) {
      d[i] = [i];
    }
    for (let j = 0;j <= b.length; j++) {
      d[0][j] = j;
    }
    for (let j = 1;j <= b.length; j++) {
      for (let i = 1;i <= a.length; i++) {
        let cost = 1;
        if (a[i - 1] === b[j - 1]) {
          cost = 0;
        } else {
          cost = 1;
        }
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[a.length][b.length];
  }
  function suggestSimilar(word, candidates) {
    if (!candidates || candidates.length === 0)
      return "";
    candidates = Array.from(new Set(candidates));
    const searchingOptions = word.startsWith("--");
    if (searchingOptions) {
      word = word.slice(2);
      candidates = candidates.map((candidate) => candidate.slice(2));
    }
    let similar = [];
    let bestDistance = maxDistance;
    const minSimilarity = 0.4;
    candidates.forEach((candidate) => {
      if (candidate.length <= 1)
        return;
      const distance = editDistance(word, candidate);
      const length = Math.max(word.length, candidate.length);
      const similarity = (length - distance) / length;
      if (similarity > minSimilarity) {
        if (distance < bestDistance) {
          bestDistance = distance;
          similar = [candidate];
        } else if (distance === bestDistance) {
          similar.push(candidate);
        }
      }
    });
    similar.sort((a, b) => a.localeCompare(b));
    if (searchingOptions) {
      similar = similar.map((candidate) => `--${candidate}`);
    }
    if (similar.length > 1) {
      return `
(Did you mean one of ${similar.join(", ")}?)`;
    }
    if (similar.length === 1) {
      return `
(Did you mean ${similar[0]}?)`;
    }
    return "";
  }
  exports.suggestSimilar = suggestSimilar;
});

// ../node_modules/commander/lib/command.js
var require_command = __commonJS((exports) => {
  var EventEmitter = __require("node:events").EventEmitter;
  var childProcess = __require("node:child_process");
  var path = __require("node:path");
  var fs = __require("node:fs");
  var process2 = __require("node:process");
  var { Argument, humanReadableArgName } = require_argument();
  var { CommanderError } = require_error();
  var { Help, stripColor } = require_help();
  var { Option, DualOptions } = require_option();
  var { suggestSimilar } = require_suggestSimilar();

  class Command extends EventEmitter {
    constructor(name) {
      super();
      this.commands = [];
      this.options = [];
      this.parent = null;
      this._allowUnknownOption = false;
      this._allowExcessArguments = false;
      this.registeredArguments = [];
      this._args = this.registeredArguments;
      this.args = [];
      this.rawArgs = [];
      this.processedArgs = [];
      this._scriptPath = null;
      this._name = name || "";
      this._optionValues = {};
      this._optionValueSources = {};
      this._storeOptionsAsProperties = false;
      this._actionHandler = null;
      this._executableHandler = false;
      this._executableFile = null;
      this._executableDir = null;
      this._defaultCommandName = null;
      this._exitCallback = null;
      this._aliases = [];
      this._combineFlagAndOptionalValue = true;
      this._description = "";
      this._summary = "";
      this._argsDescription = undefined;
      this._enablePositionalOptions = false;
      this._passThroughOptions = false;
      this._lifeCycleHooks = {};
      this._showHelpAfterError = false;
      this._showSuggestionAfterError = true;
      this._savedState = null;
      this._outputConfiguration = {
        writeOut: (str) => process2.stdout.write(str),
        writeErr: (str) => process2.stderr.write(str),
        outputError: (str, write) => write(str),
        getOutHelpWidth: () => process2.stdout.isTTY ? process2.stdout.columns : undefined,
        getErrHelpWidth: () => process2.stderr.isTTY ? process2.stderr.columns : undefined,
        getOutHasColors: () => useColor() ?? (process2.stdout.isTTY && process2.stdout.hasColors?.()),
        getErrHasColors: () => useColor() ?? (process2.stderr.isTTY && process2.stderr.hasColors?.()),
        stripColor: (str) => stripColor(str)
      };
      this._hidden = false;
      this._helpOption = undefined;
      this._addImplicitHelpCommand = undefined;
      this._helpCommand = undefined;
      this._helpConfiguration = {};
      this._helpGroupHeading = undefined;
      this._defaultCommandGroup = undefined;
      this._defaultOptionGroup = undefined;
    }
    copyInheritedSettings(sourceCommand) {
      this._outputConfiguration = sourceCommand._outputConfiguration;
      this._helpOption = sourceCommand._helpOption;
      this._helpCommand = sourceCommand._helpCommand;
      this._helpConfiguration = sourceCommand._helpConfiguration;
      this._exitCallback = sourceCommand._exitCallback;
      this._storeOptionsAsProperties = sourceCommand._storeOptionsAsProperties;
      this._combineFlagAndOptionalValue = sourceCommand._combineFlagAndOptionalValue;
      this._allowExcessArguments = sourceCommand._allowExcessArguments;
      this._enablePositionalOptions = sourceCommand._enablePositionalOptions;
      this._showHelpAfterError = sourceCommand._showHelpAfterError;
      this._showSuggestionAfterError = sourceCommand._showSuggestionAfterError;
      return this;
    }
    _getCommandAndAncestors() {
      const result = [];
      for (let command = this;command; command = command.parent) {
        result.push(command);
      }
      return result;
    }
    command(nameAndArgs, actionOptsOrExecDesc, execOpts) {
      let desc = actionOptsOrExecDesc;
      let opts = execOpts;
      if (typeof desc === "object" && desc !== null) {
        opts = desc;
        desc = null;
      }
      opts = opts || {};
      const [, name, args] = nameAndArgs.match(/([^ ]+) *(.*)/);
      const cmd = this.createCommand(name);
      if (desc) {
        cmd.description(desc);
        cmd._executableHandler = true;
      }
      if (opts.isDefault)
        this._defaultCommandName = cmd._name;
      cmd._hidden = !!(opts.noHelp || opts.hidden);
      cmd._executableFile = opts.executableFile || null;
      if (args)
        cmd.arguments(args);
      this._registerCommand(cmd);
      cmd.parent = this;
      cmd.copyInheritedSettings(this);
      if (desc)
        return this;
      return cmd;
    }
    createCommand(name) {
      return new Command(name);
    }
    createHelp() {
      return Object.assign(new Help, this.configureHelp());
    }
    configureHelp(configuration) {
      if (configuration === undefined)
        return this._helpConfiguration;
      this._helpConfiguration = configuration;
      return this;
    }
    configureOutput(configuration) {
      if (configuration === undefined)
        return this._outputConfiguration;
      this._outputConfiguration = Object.assign({}, this._outputConfiguration, configuration);
      return this;
    }
    showHelpAfterError(displayHelp = true) {
      if (typeof displayHelp !== "string")
        displayHelp = !!displayHelp;
      this._showHelpAfterError = displayHelp;
      return this;
    }
    showSuggestionAfterError(displaySuggestion = true) {
      this._showSuggestionAfterError = !!displaySuggestion;
      return this;
    }
    addCommand(cmd, opts) {
      if (!cmd._name) {
        throw new Error(`Command passed to .addCommand() must have a name
- specify the name in Command constructor or using .name()`);
      }
      opts = opts || {};
      if (opts.isDefault)
        this._defaultCommandName = cmd._name;
      if (opts.noHelp || opts.hidden)
        cmd._hidden = true;
      this._registerCommand(cmd);
      cmd.parent = this;
      cmd._checkForBrokenPassThrough();
      return this;
    }
    createArgument(name, description) {
      return new Argument(name, description);
    }
    argument(name, description, parseArg, defaultValue) {
      const argument = this.createArgument(name, description);
      if (typeof parseArg === "function") {
        argument.default(defaultValue).argParser(parseArg);
      } else {
        argument.default(parseArg);
      }
      this.addArgument(argument);
      return this;
    }
    arguments(names) {
      names.trim().split(/ +/).forEach((detail) => {
        this.argument(detail);
      });
      return this;
    }
    addArgument(argument) {
      const previousArgument = this.registeredArguments.slice(-1)[0];
      if (previousArgument && previousArgument.variadic) {
        throw new Error(`only the last argument can be variadic '${previousArgument.name()}'`);
      }
      if (argument.required && argument.defaultValue !== undefined && argument.parseArg === undefined) {
        throw new Error(`a default value for a required argument is never used: '${argument.name()}'`);
      }
      this.registeredArguments.push(argument);
      return this;
    }
    helpCommand(enableOrNameAndArgs, description) {
      if (typeof enableOrNameAndArgs === "boolean") {
        this._addImplicitHelpCommand = enableOrNameAndArgs;
        if (enableOrNameAndArgs && this._defaultCommandGroup) {
          this._initCommandGroup(this._getHelpCommand());
        }
        return this;
      }
      const nameAndArgs = enableOrNameAndArgs ?? "help [command]";
      const [, helpName, helpArgs] = nameAndArgs.match(/([^ ]+) *(.*)/);
      const helpDescription = description ?? "display help for command";
      const helpCommand = this.createCommand(helpName);
      helpCommand.helpOption(false);
      if (helpArgs)
        helpCommand.arguments(helpArgs);
      if (helpDescription)
        helpCommand.description(helpDescription);
      this._addImplicitHelpCommand = true;
      this._helpCommand = helpCommand;
      if (enableOrNameAndArgs || description)
        this._initCommandGroup(helpCommand);
      return this;
    }
    addHelpCommand(helpCommand, deprecatedDescription) {
      if (typeof helpCommand !== "object") {
        this.helpCommand(helpCommand, deprecatedDescription);
        return this;
      }
      this._addImplicitHelpCommand = true;
      this._helpCommand = helpCommand;
      this._initCommandGroup(helpCommand);
      return this;
    }
    _getHelpCommand() {
      const hasImplicitHelpCommand = this._addImplicitHelpCommand ?? (this.commands.length && !this._actionHandler && !this._findCommand("help"));
      if (hasImplicitHelpCommand) {
        if (this._helpCommand === undefined) {
          this.helpCommand(undefined, undefined);
        }
        return this._helpCommand;
      }
      return null;
    }
    hook(event, listener) {
      const allowedValues = ["preSubcommand", "preAction", "postAction"];
      if (!allowedValues.includes(event)) {
        throw new Error(`Unexpected value for event passed to hook : '${event}'.
Expecting one of '${allowedValues.join("', '")}'`);
      }
      if (this._lifeCycleHooks[event]) {
        this._lifeCycleHooks[event].push(listener);
      } else {
        this._lifeCycleHooks[event] = [listener];
      }
      return this;
    }
    exitOverride(fn) {
      if (fn) {
        this._exitCallback = fn;
      } else {
        this._exitCallback = (err) => {
          if (err.code !== "commander.executeSubCommandAsync") {
            throw err;
          } else {}
        };
      }
      return this;
    }
    _exit(exitCode, code, message) {
      if (this._exitCallback) {
        this._exitCallback(new CommanderError(exitCode, code, message));
      }
      process2.exit(exitCode);
    }
    action(fn) {
      const listener = (args) => {
        const expectedArgsCount = this.registeredArguments.length;
        const actionArgs = args.slice(0, expectedArgsCount);
        if (this._storeOptionsAsProperties) {
          actionArgs[expectedArgsCount] = this;
        } else {
          actionArgs[expectedArgsCount] = this.opts();
        }
        actionArgs.push(this);
        return fn.apply(this, actionArgs);
      };
      this._actionHandler = listener;
      return this;
    }
    createOption(flags, description) {
      return new Option(flags, description);
    }
    _callParseArg(target, value, previous, invalidArgumentMessage) {
      try {
        return target.parseArg(value, previous);
      } catch (err) {
        if (err.code === "commander.invalidArgument") {
          const message = `${invalidArgumentMessage} ${err.message}`;
          this.error(message, { exitCode: err.exitCode, code: err.code });
        }
        throw err;
      }
    }
    _registerOption(option) {
      const matchingOption = option.short && this._findOption(option.short) || option.long && this._findOption(option.long);
      if (matchingOption) {
        const matchingFlag = option.long && this._findOption(option.long) ? option.long : option.short;
        throw new Error(`Cannot add option '${option.flags}'${this._name && ` to command '${this._name}'`} due to conflicting flag '${matchingFlag}'
-  already used by option '${matchingOption.flags}'`);
      }
      this._initOptionGroup(option);
      this.options.push(option);
    }
    _registerCommand(command) {
      const knownBy = (cmd) => {
        return [cmd.name()].concat(cmd.aliases());
      };
      const alreadyUsed = knownBy(command).find((name) => this._findCommand(name));
      if (alreadyUsed) {
        const existingCmd = knownBy(this._findCommand(alreadyUsed)).join("|");
        const newCmd = knownBy(command).join("|");
        throw new Error(`cannot add command '${newCmd}' as already have command '${existingCmd}'`);
      }
      this._initCommandGroup(command);
      this.commands.push(command);
    }
    addOption(option) {
      this._registerOption(option);
      const oname = option.name();
      const name = option.attributeName();
      if (option.negate) {
        const positiveLongFlag = option.long.replace(/^--no-/, "--");
        if (!this._findOption(positiveLongFlag)) {
          this.setOptionValueWithSource(name, option.defaultValue === undefined ? true : option.defaultValue, "default");
        }
      } else if (option.defaultValue !== undefined) {
        this.setOptionValueWithSource(name, option.defaultValue, "default");
      }
      const handleOptionValue = (val, invalidValueMessage, valueSource) => {
        if (val == null && option.presetArg !== undefined) {
          val = option.presetArg;
        }
        const oldValue = this.getOptionValue(name);
        if (val !== null && option.parseArg) {
          val = this._callParseArg(option, val, oldValue, invalidValueMessage);
        } else if (val !== null && option.variadic) {
          val = option._concatValue(val, oldValue);
        }
        if (val == null) {
          if (option.negate) {
            val = false;
          } else if (option.isBoolean() || option.optional) {
            val = true;
          } else {
            val = "";
          }
        }
        this.setOptionValueWithSource(name, val, valueSource);
      };
      this.on("option:" + oname, (val) => {
        const invalidValueMessage = `error: option '${option.flags}' argument '${val}' is invalid.`;
        handleOptionValue(val, invalidValueMessage, "cli");
      });
      if (option.envVar) {
        this.on("optionEnv:" + oname, (val) => {
          const invalidValueMessage = `error: option '${option.flags}' value '${val}' from env '${option.envVar}' is invalid.`;
          handleOptionValue(val, invalidValueMessage, "env");
        });
      }
      return this;
    }
    _optionEx(config, flags, description, fn, defaultValue) {
      if (typeof flags === "object" && flags instanceof Option) {
        throw new Error("To add an Option object use addOption() instead of option() or requiredOption()");
      }
      const option = this.createOption(flags, description);
      option.makeOptionMandatory(!!config.mandatory);
      if (typeof fn === "function") {
        option.default(defaultValue).argParser(fn);
      } else if (fn instanceof RegExp) {
        const regex = fn;
        fn = (val, def) => {
          const m = regex.exec(val);
          return m ? m[0] : def;
        };
        option.default(defaultValue).argParser(fn);
      } else {
        option.default(fn);
      }
      return this.addOption(option);
    }
    option(flags, description, parseArg, defaultValue) {
      return this._optionEx({}, flags, description, parseArg, defaultValue);
    }
    requiredOption(flags, description, parseArg, defaultValue) {
      return this._optionEx({ mandatory: true }, flags, description, parseArg, defaultValue);
    }
    combineFlagAndOptionalValue(combine = true) {
      this._combineFlagAndOptionalValue = !!combine;
      return this;
    }
    allowUnknownOption(allowUnknown = true) {
      this._allowUnknownOption = !!allowUnknown;
      return this;
    }
    allowExcessArguments(allowExcess = true) {
      this._allowExcessArguments = !!allowExcess;
      return this;
    }
    enablePositionalOptions(positional = true) {
      this._enablePositionalOptions = !!positional;
      return this;
    }
    passThroughOptions(passThrough = true) {
      this._passThroughOptions = !!passThrough;
      this._checkForBrokenPassThrough();
      return this;
    }
    _checkForBrokenPassThrough() {
      if (this.parent && this._passThroughOptions && !this.parent._enablePositionalOptions) {
        throw new Error(`passThroughOptions cannot be used for '${this._name}' without turning on enablePositionalOptions for parent command(s)`);
      }
    }
    storeOptionsAsProperties(storeAsProperties = true) {
      if (this.options.length) {
        throw new Error("call .storeOptionsAsProperties() before adding options");
      }
      if (Object.keys(this._optionValues).length) {
        throw new Error("call .storeOptionsAsProperties() before setting option values");
      }
      this._storeOptionsAsProperties = !!storeAsProperties;
      return this;
    }
    getOptionValue(key) {
      if (this._storeOptionsAsProperties) {
        return this[key];
      }
      return this._optionValues[key];
    }
    setOptionValue(key, value) {
      return this.setOptionValueWithSource(key, value, undefined);
    }
    setOptionValueWithSource(key, value, source) {
      if (this._storeOptionsAsProperties) {
        this[key] = value;
      } else {
        this._optionValues[key] = value;
      }
      this._optionValueSources[key] = source;
      return this;
    }
    getOptionValueSource(key) {
      return this._optionValueSources[key];
    }
    getOptionValueSourceWithGlobals(key) {
      let source;
      this._getCommandAndAncestors().forEach((cmd) => {
        if (cmd.getOptionValueSource(key) !== undefined) {
          source = cmd.getOptionValueSource(key);
        }
      });
      return source;
    }
    _prepareUserArgs(argv, parseOptions) {
      if (argv !== undefined && !Array.isArray(argv)) {
        throw new Error("first parameter to parse must be array or undefined");
      }
      parseOptions = parseOptions || {};
      if (argv === undefined && parseOptions.from === undefined) {
        if (process2.versions?.electron) {
          parseOptions.from = "electron";
        }
        const execArgv = process2.execArgv ?? [];
        if (execArgv.includes("-e") || execArgv.includes("--eval") || execArgv.includes("-p") || execArgv.includes("--print")) {
          parseOptions.from = "eval";
        }
      }
      if (argv === undefined) {
        argv = process2.argv;
      }
      this.rawArgs = argv.slice();
      let userArgs;
      switch (parseOptions.from) {
        case undefined:
        case "node":
          this._scriptPath = argv[1];
          userArgs = argv.slice(2);
          break;
        case "electron":
          if (process2.defaultApp) {
            this._scriptPath = argv[1];
            userArgs = argv.slice(2);
          } else {
            userArgs = argv.slice(1);
          }
          break;
        case "user":
          userArgs = argv.slice(0);
          break;
        case "eval":
          userArgs = argv.slice(1);
          break;
        default:
          throw new Error(`unexpected parse option { from: '${parseOptions.from}' }`);
      }
      if (!this._name && this._scriptPath)
        this.nameFromFilename(this._scriptPath);
      this._name = this._name || "program";
      return userArgs;
    }
    parse(argv, parseOptions) {
      this._prepareForParse();
      const userArgs = this._prepareUserArgs(argv, parseOptions);
      this._parseCommand([], userArgs);
      return this;
    }
    async parseAsync(argv, parseOptions) {
      this._prepareForParse();
      const userArgs = this._prepareUserArgs(argv, parseOptions);
      await this._parseCommand([], userArgs);
      return this;
    }
    _prepareForParse() {
      if (this._savedState === null) {
        this.saveStateBeforeParse();
      } else {
        this.restoreStateBeforeParse();
      }
    }
    saveStateBeforeParse() {
      this._savedState = {
        _name: this._name,
        _optionValues: { ...this._optionValues },
        _optionValueSources: { ...this._optionValueSources }
      };
    }
    restoreStateBeforeParse() {
      if (this._storeOptionsAsProperties)
        throw new Error(`Can not call parse again when storeOptionsAsProperties is true.
- either make a new Command for each call to parse, or stop storing options as properties`);
      this._name = this._savedState._name;
      this._scriptPath = null;
      this.rawArgs = [];
      this._optionValues = { ...this._savedState._optionValues };
      this._optionValueSources = { ...this._savedState._optionValueSources };
      this.args = [];
      this.processedArgs = [];
    }
    _checkForMissingExecutable(executableFile, executableDir, subcommandName) {
      if (fs.existsSync(executableFile))
        return;
      const executableDirMessage = executableDir ? `searched for local subcommand relative to directory '${executableDir}'` : "no directory for search for local subcommand, use .executableDir() to supply a custom directory";
      const executableMissing = `'${executableFile}' does not exist
 - if '${subcommandName}' is not meant to be an executable command, remove description parameter from '.command()' and use '.description()' instead
 - if the default executable name is not suitable, use the executableFile option to supply a custom name or path
 - ${executableDirMessage}`;
      throw new Error(executableMissing);
    }
    _executeSubCommand(subcommand, args) {
      args = args.slice();
      let launchWithNode = false;
      const sourceExt = [".js", ".ts", ".tsx", ".mjs", ".cjs"];
      function findFile(baseDir, baseName) {
        const localBin = path.resolve(baseDir, baseName);
        if (fs.existsSync(localBin))
          return localBin;
        if (sourceExt.includes(path.extname(baseName)))
          return;
        const foundExt = sourceExt.find((ext) => fs.existsSync(`${localBin}${ext}`));
        if (foundExt)
          return `${localBin}${foundExt}`;
        return;
      }
      this._checkForMissingMandatoryOptions();
      this._checkForConflictingOptions();
      let executableFile = subcommand._executableFile || `${this._name}-${subcommand._name}`;
      let executableDir = this._executableDir || "";
      if (this._scriptPath) {
        let resolvedScriptPath;
        try {
          resolvedScriptPath = fs.realpathSync(this._scriptPath);
        } catch {
          resolvedScriptPath = this._scriptPath;
        }
        executableDir = path.resolve(path.dirname(resolvedScriptPath), executableDir);
      }
      if (executableDir) {
        let localFile = findFile(executableDir, executableFile);
        if (!localFile && !subcommand._executableFile && this._scriptPath) {
          const legacyName = path.basename(this._scriptPath, path.extname(this._scriptPath));
          if (legacyName !== this._name) {
            localFile = findFile(executableDir, `${legacyName}-${subcommand._name}`);
          }
        }
        executableFile = localFile || executableFile;
      }
      launchWithNode = sourceExt.includes(path.extname(executableFile));
      let proc;
      if (process2.platform !== "win32") {
        if (launchWithNode) {
          args.unshift(executableFile);
          args = incrementNodeInspectorPort(process2.execArgv).concat(args);
          proc = childProcess.spawn(process2.argv[0], args, { stdio: "inherit" });
        } else {
          proc = childProcess.spawn(executableFile, args, { stdio: "inherit" });
        }
      } else {
        this._checkForMissingExecutable(executableFile, executableDir, subcommand._name);
        args.unshift(executableFile);
        args = incrementNodeInspectorPort(process2.execArgv).concat(args);
        proc = childProcess.spawn(process2.execPath, args, { stdio: "inherit" });
      }
      if (!proc.killed) {
        const signals = ["SIGUSR1", "SIGUSR2", "SIGTERM", "SIGINT", "SIGHUP"];
        signals.forEach((signal) => {
          process2.on(signal, () => {
            if (proc.killed === false && proc.exitCode === null) {
              proc.kill(signal);
            }
          });
        });
      }
      const exitCallback = this._exitCallback;
      proc.on("close", (code) => {
        code = code ?? 1;
        if (!exitCallback) {
          process2.exit(code);
        } else {
          exitCallback(new CommanderError(code, "commander.executeSubCommandAsync", "(close)"));
        }
      });
      proc.on("error", (err) => {
        if (err.code === "ENOENT") {
          this._checkForMissingExecutable(executableFile, executableDir, subcommand._name);
        } else if (err.code === "EACCES") {
          throw new Error(`'${executableFile}' not executable`);
        }
        if (!exitCallback) {
          process2.exit(1);
        } else {
          const wrappedError = new CommanderError(1, "commander.executeSubCommandAsync", "(error)");
          wrappedError.nestedError = err;
          exitCallback(wrappedError);
        }
      });
      this.runningCommand = proc;
    }
    _dispatchSubcommand(commandName, operands, unknown) {
      const subCommand = this._findCommand(commandName);
      if (!subCommand)
        this.help({ error: true });
      subCommand._prepareForParse();
      let promiseChain;
      promiseChain = this._chainOrCallSubCommandHook(promiseChain, subCommand, "preSubcommand");
      promiseChain = this._chainOrCall(promiseChain, () => {
        if (subCommand._executableHandler) {
          this._executeSubCommand(subCommand, operands.concat(unknown));
        } else {
          return subCommand._parseCommand(operands, unknown);
        }
      });
      return promiseChain;
    }
    _dispatchHelpCommand(subcommandName) {
      if (!subcommandName) {
        this.help();
      }
      const subCommand = this._findCommand(subcommandName);
      if (subCommand && !subCommand._executableHandler) {
        subCommand.help();
      }
      return this._dispatchSubcommand(subcommandName, [], [this._getHelpOption()?.long ?? this._getHelpOption()?.short ?? "--help"]);
    }
    _checkNumberOfArguments() {
      this.registeredArguments.forEach((arg, i) => {
        if (arg.required && this.args[i] == null) {
          this.missingArgument(arg.name());
        }
      });
      if (this.registeredArguments.length > 0 && this.registeredArguments[this.registeredArguments.length - 1].variadic) {
        return;
      }
      if (this.args.length > this.registeredArguments.length) {
        this._excessArguments(this.args);
      }
    }
    _processArguments() {
      const myParseArg = (argument, value, previous) => {
        let parsedValue = value;
        if (value !== null && argument.parseArg) {
          const invalidValueMessage = `error: command-argument value '${value}' is invalid for argument '${argument.name()}'.`;
          parsedValue = this._callParseArg(argument, value, previous, invalidValueMessage);
        }
        return parsedValue;
      };
      this._checkNumberOfArguments();
      const processedArgs = [];
      this.registeredArguments.forEach((declaredArg, index) => {
        let value = declaredArg.defaultValue;
        if (declaredArg.variadic) {
          if (index < this.args.length) {
            value = this.args.slice(index);
            if (declaredArg.parseArg) {
              value = value.reduce((processed, v) => {
                return myParseArg(declaredArg, v, processed);
              }, declaredArg.defaultValue);
            }
          } else if (value === undefined) {
            value = [];
          }
        } else if (index < this.args.length) {
          value = this.args[index];
          if (declaredArg.parseArg) {
            value = myParseArg(declaredArg, value, declaredArg.defaultValue);
          }
        }
        processedArgs[index] = value;
      });
      this.processedArgs = processedArgs;
    }
    _chainOrCall(promise, fn) {
      if (promise && promise.then && typeof promise.then === "function") {
        return promise.then(() => fn());
      }
      return fn();
    }
    _chainOrCallHooks(promise, event) {
      let result = promise;
      const hooks = [];
      this._getCommandAndAncestors().reverse().filter((cmd) => cmd._lifeCycleHooks[event] !== undefined).forEach((hookedCommand) => {
        hookedCommand._lifeCycleHooks[event].forEach((callback) => {
          hooks.push({ hookedCommand, callback });
        });
      });
      if (event === "postAction") {
        hooks.reverse();
      }
      hooks.forEach((hookDetail) => {
        result = this._chainOrCall(result, () => {
          return hookDetail.callback(hookDetail.hookedCommand, this);
        });
      });
      return result;
    }
    _chainOrCallSubCommandHook(promise, subCommand, event) {
      let result = promise;
      if (this._lifeCycleHooks[event] !== undefined) {
        this._lifeCycleHooks[event].forEach((hook) => {
          result = this._chainOrCall(result, () => {
            return hook(this, subCommand);
          });
        });
      }
      return result;
    }
    _parseCommand(operands, unknown) {
      const parsed = this.parseOptions(unknown);
      this._parseOptionsEnv();
      this._parseOptionsImplied();
      operands = operands.concat(parsed.operands);
      unknown = parsed.unknown;
      this.args = operands.concat(unknown);
      if (operands && this._findCommand(operands[0])) {
        return this._dispatchSubcommand(operands[0], operands.slice(1), unknown);
      }
      if (this._getHelpCommand() && operands[0] === this._getHelpCommand().name()) {
        return this._dispatchHelpCommand(operands[1]);
      }
      if (this._defaultCommandName) {
        this._outputHelpIfRequested(unknown);
        return this._dispatchSubcommand(this._defaultCommandName, operands, unknown);
      }
      if (this.commands.length && this.args.length === 0 && !this._actionHandler && !this._defaultCommandName) {
        this.help({ error: true });
      }
      this._outputHelpIfRequested(parsed.unknown);
      this._checkForMissingMandatoryOptions();
      this._checkForConflictingOptions();
      const checkForUnknownOptions = () => {
        if (parsed.unknown.length > 0) {
          this.unknownOption(parsed.unknown[0]);
        }
      };
      const commandEvent = `command:${this.name()}`;
      if (this._actionHandler) {
        checkForUnknownOptions();
        this._processArguments();
        let promiseChain;
        promiseChain = this._chainOrCallHooks(promiseChain, "preAction");
        promiseChain = this._chainOrCall(promiseChain, () => this._actionHandler(this.processedArgs));
        if (this.parent) {
          promiseChain = this._chainOrCall(promiseChain, () => {
            this.parent.emit(commandEvent, operands, unknown);
          });
        }
        promiseChain = this._chainOrCallHooks(promiseChain, "postAction");
        return promiseChain;
      }
      if (this.parent && this.parent.listenerCount(commandEvent)) {
        checkForUnknownOptions();
        this._processArguments();
        this.parent.emit(commandEvent, operands, unknown);
      } else if (operands.length) {
        if (this._findCommand("*")) {
          return this._dispatchSubcommand("*", operands, unknown);
        }
        if (this.listenerCount("command:*")) {
          this.emit("command:*", operands, unknown);
        } else if (this.commands.length) {
          this.unknownCommand();
        } else {
          checkForUnknownOptions();
          this._processArguments();
        }
      } else if (this.commands.length) {
        checkForUnknownOptions();
        this.help({ error: true });
      } else {
        checkForUnknownOptions();
        this._processArguments();
      }
    }
    _findCommand(name) {
      if (!name)
        return;
      return this.commands.find((cmd) => cmd._name === name || cmd._aliases.includes(name));
    }
    _findOption(arg) {
      return this.options.find((option) => option.is(arg));
    }
    _checkForMissingMandatoryOptions() {
      this._getCommandAndAncestors().forEach((cmd) => {
        cmd.options.forEach((anOption) => {
          if (anOption.mandatory && cmd.getOptionValue(anOption.attributeName()) === undefined) {
            cmd.missingMandatoryOptionValue(anOption);
          }
        });
      });
    }
    _checkForConflictingLocalOptions() {
      const definedNonDefaultOptions = this.options.filter((option) => {
        const optionKey = option.attributeName();
        if (this.getOptionValue(optionKey) === undefined) {
          return false;
        }
        return this.getOptionValueSource(optionKey) !== "default";
      });
      const optionsWithConflicting = definedNonDefaultOptions.filter((option) => option.conflictsWith.length > 0);
      optionsWithConflicting.forEach((option) => {
        const conflictingAndDefined = definedNonDefaultOptions.find((defined) => option.conflictsWith.includes(defined.attributeName()));
        if (conflictingAndDefined) {
          this._conflictingOption(option, conflictingAndDefined);
        }
      });
    }
    _checkForConflictingOptions() {
      this._getCommandAndAncestors().forEach((cmd) => {
        cmd._checkForConflictingLocalOptions();
      });
    }
    parseOptions(argv) {
      const operands = [];
      const unknown = [];
      let dest = operands;
      const args = argv.slice();
      function maybeOption(arg) {
        return arg.length > 1 && arg[0] === "-";
      }
      const negativeNumberArg = (arg) => {
        if (!/^-\d*\.?\d+(e[+-]?\d+)?$/.test(arg))
          return false;
        return !this._getCommandAndAncestors().some((cmd) => cmd.options.map((opt) => opt.short).some((short) => /^-\d$/.test(short)));
      };
      let activeVariadicOption = null;
      while (args.length) {
        const arg = args.shift();
        if (arg === "--") {
          if (dest === unknown)
            dest.push(arg);
          dest.push(...args);
          break;
        }
        if (activeVariadicOption && (!maybeOption(arg) || negativeNumberArg(arg))) {
          this.emit(`option:${activeVariadicOption.name()}`, arg);
          continue;
        }
        activeVariadicOption = null;
        if (maybeOption(arg)) {
          const option = this._findOption(arg);
          if (option) {
            if (option.required) {
              const value = args.shift();
              if (value === undefined)
                this.optionMissingArgument(option);
              this.emit(`option:${option.name()}`, value);
            } else if (option.optional) {
              let value = null;
              if (args.length > 0 && (!maybeOption(args[0]) || negativeNumberArg(args[0]))) {
                value = args.shift();
              }
              this.emit(`option:${option.name()}`, value);
            } else {
              this.emit(`option:${option.name()}`);
            }
            activeVariadicOption = option.variadic ? option : null;
            continue;
          }
        }
        if (arg.length > 2 && arg[0] === "-" && arg[1] !== "-") {
          const option = this._findOption(`-${arg[1]}`);
          if (option) {
            if (option.required || option.optional && this._combineFlagAndOptionalValue) {
              this.emit(`option:${option.name()}`, arg.slice(2));
            } else {
              this.emit(`option:${option.name()}`);
              args.unshift(`-${arg.slice(2)}`);
            }
            continue;
          }
        }
        if (/^--[^=]+=/.test(arg)) {
          const index = arg.indexOf("=");
          const option = this._findOption(arg.slice(0, index));
          if (option && (option.required || option.optional)) {
            this.emit(`option:${option.name()}`, arg.slice(index + 1));
            continue;
          }
        }
        if (dest === operands && maybeOption(arg) && !(this.commands.length === 0 && negativeNumberArg(arg))) {
          dest = unknown;
        }
        if ((this._enablePositionalOptions || this._passThroughOptions) && operands.length === 0 && unknown.length === 0) {
          if (this._findCommand(arg)) {
            operands.push(arg);
            if (args.length > 0)
              unknown.push(...args);
            break;
          } else if (this._getHelpCommand() && arg === this._getHelpCommand().name()) {
            operands.push(arg);
            if (args.length > 0)
              operands.push(...args);
            break;
          } else if (this._defaultCommandName) {
            unknown.push(arg);
            if (args.length > 0)
              unknown.push(...args);
            break;
          }
        }
        if (this._passThroughOptions) {
          dest.push(arg);
          if (args.length > 0)
            dest.push(...args);
          break;
        }
        dest.push(arg);
      }
      return { operands, unknown };
    }
    opts() {
      if (this._storeOptionsAsProperties) {
        const result = {};
        const len = this.options.length;
        for (let i = 0;i < len; i++) {
          const key = this.options[i].attributeName();
          result[key] = key === this._versionOptionName ? this._version : this[key];
        }
        return result;
      }
      return this._optionValues;
    }
    optsWithGlobals() {
      return this._getCommandAndAncestors().reduce((combinedOptions, cmd) => Object.assign(combinedOptions, cmd.opts()), {});
    }
    error(message, errorOptions) {
      this._outputConfiguration.outputError(`${message}
`, this._outputConfiguration.writeErr);
      if (typeof this._showHelpAfterError === "string") {
        this._outputConfiguration.writeErr(`${this._showHelpAfterError}
`);
      } else if (this._showHelpAfterError) {
        this._outputConfiguration.writeErr(`
`);
        this.outputHelp({ error: true });
      }
      const config = errorOptions || {};
      const exitCode = config.exitCode || 1;
      const code = config.code || "commander.error";
      this._exit(exitCode, code, message);
    }
    _parseOptionsEnv() {
      this.options.forEach((option) => {
        if (option.envVar && option.envVar in process2.env) {
          const optionKey = option.attributeName();
          if (this.getOptionValue(optionKey) === undefined || ["default", "config", "env"].includes(this.getOptionValueSource(optionKey))) {
            if (option.required || option.optional) {
              this.emit(`optionEnv:${option.name()}`, process2.env[option.envVar]);
            } else {
              this.emit(`optionEnv:${option.name()}`);
            }
          }
        }
      });
    }
    _parseOptionsImplied() {
      const dualHelper = new DualOptions(this.options);
      const hasCustomOptionValue = (optionKey) => {
        return this.getOptionValue(optionKey) !== undefined && !["default", "implied"].includes(this.getOptionValueSource(optionKey));
      };
      this.options.filter((option) => option.implied !== undefined && hasCustomOptionValue(option.attributeName()) && dualHelper.valueFromOption(this.getOptionValue(option.attributeName()), option)).forEach((option) => {
        Object.keys(option.implied).filter((impliedKey) => !hasCustomOptionValue(impliedKey)).forEach((impliedKey) => {
          this.setOptionValueWithSource(impliedKey, option.implied[impliedKey], "implied");
        });
      });
    }
    missingArgument(name) {
      const message = `error: missing required argument '${name}'`;
      this.error(message, { code: "commander.missingArgument" });
    }
    optionMissingArgument(option) {
      const message = `error: option '${option.flags}' argument missing`;
      this.error(message, { code: "commander.optionMissingArgument" });
    }
    missingMandatoryOptionValue(option) {
      const message = `error: required option '${option.flags}' not specified`;
      this.error(message, { code: "commander.missingMandatoryOptionValue" });
    }
    _conflictingOption(option, conflictingOption) {
      const findBestOptionFromValue = (option2) => {
        const optionKey = option2.attributeName();
        const optionValue = this.getOptionValue(optionKey);
        const negativeOption = this.options.find((target) => target.negate && optionKey === target.attributeName());
        const positiveOption = this.options.find((target) => !target.negate && optionKey === target.attributeName());
        if (negativeOption && (negativeOption.presetArg === undefined && optionValue === false || negativeOption.presetArg !== undefined && optionValue === negativeOption.presetArg)) {
          return negativeOption;
        }
        return positiveOption || option2;
      };
      const getErrorMessage = (option2) => {
        const bestOption = findBestOptionFromValue(option2);
        const optionKey = bestOption.attributeName();
        const source = this.getOptionValueSource(optionKey);
        if (source === "env") {
          return `environment variable '${bestOption.envVar}'`;
        }
        return `option '${bestOption.flags}'`;
      };
      const message = `error: ${getErrorMessage(option)} cannot be used with ${getErrorMessage(conflictingOption)}`;
      this.error(message, { code: "commander.conflictingOption" });
    }
    unknownOption(flag) {
      if (this._allowUnknownOption)
        return;
      let suggestion = "";
      if (flag.startsWith("--") && this._showSuggestionAfterError) {
        let candidateFlags = [];
        let command = this;
        do {
          const moreFlags = command.createHelp().visibleOptions(command).filter((option) => option.long).map((option) => option.long);
          candidateFlags = candidateFlags.concat(moreFlags);
          command = command.parent;
        } while (command && !command._enablePositionalOptions);
        suggestion = suggestSimilar(flag, candidateFlags);
      }
      const message = `error: unknown option '${flag}'${suggestion}`;
      this.error(message, { code: "commander.unknownOption" });
    }
    _excessArguments(receivedArgs) {
      if (this._allowExcessArguments)
        return;
      const expected = this.registeredArguments.length;
      const s = expected === 1 ? "" : "s";
      const forSubcommand = this.parent ? ` for '${this.name()}'` : "";
      const message = `error: too many arguments${forSubcommand}. Expected ${expected} argument${s} but got ${receivedArgs.length}.`;
      this.error(message, { code: "commander.excessArguments" });
    }
    unknownCommand() {
      const unknownName = this.args[0];
      let suggestion = "";
      if (this._showSuggestionAfterError) {
        const candidateNames = [];
        this.createHelp().visibleCommands(this).forEach((command) => {
          candidateNames.push(command.name());
          if (command.alias())
            candidateNames.push(command.alias());
        });
        suggestion = suggestSimilar(unknownName, candidateNames);
      }
      const message = `error: unknown command '${unknownName}'${suggestion}`;
      this.error(message, { code: "commander.unknownCommand" });
    }
    version(str, flags, description) {
      if (str === undefined)
        return this._version;
      this._version = str;
      flags = flags || "-V, --version";
      description = description || "output the version number";
      const versionOption = this.createOption(flags, description);
      this._versionOptionName = versionOption.attributeName();
      this._registerOption(versionOption);
      this.on("option:" + versionOption.name(), () => {
        this._outputConfiguration.writeOut(`${str}
`);
        this._exit(0, "commander.version", str);
      });
      return this;
    }
    description(str, argsDescription) {
      if (str === undefined && argsDescription === undefined)
        return this._description;
      this._description = str;
      if (argsDescription) {
        this._argsDescription = argsDescription;
      }
      return this;
    }
    summary(str) {
      if (str === undefined)
        return this._summary;
      this._summary = str;
      return this;
    }
    alias(alias) {
      if (alias === undefined)
        return this._aliases[0];
      let command = this;
      if (this.commands.length !== 0 && this.commands[this.commands.length - 1]._executableHandler) {
        command = this.commands[this.commands.length - 1];
      }
      if (alias === command._name)
        throw new Error("Command alias can't be the same as its name");
      const matchingCommand = this.parent?._findCommand(alias);
      if (matchingCommand) {
        const existingCmd = [matchingCommand.name()].concat(matchingCommand.aliases()).join("|");
        throw new Error(`cannot add alias '${alias}' to command '${this.name()}' as already have command '${existingCmd}'`);
      }
      command._aliases.push(alias);
      return this;
    }
    aliases(aliases) {
      if (aliases === undefined)
        return this._aliases;
      aliases.forEach((alias) => this.alias(alias));
      return this;
    }
    usage(str) {
      if (str === undefined) {
        if (this._usage)
          return this._usage;
        const args = this.registeredArguments.map((arg) => {
          return humanReadableArgName(arg);
        });
        return [].concat(this.options.length || this._helpOption !== null ? "[options]" : [], this.commands.length ? "[command]" : [], this.registeredArguments.length ? args : []).join(" ");
      }
      this._usage = str;
      return this;
    }
    name(str) {
      if (str === undefined)
        return this._name;
      this._name = str;
      return this;
    }
    helpGroup(heading) {
      if (heading === undefined)
        return this._helpGroupHeading ?? "";
      this._helpGroupHeading = heading;
      return this;
    }
    commandsGroup(heading) {
      if (heading === undefined)
        return this._defaultCommandGroup ?? "";
      this._defaultCommandGroup = heading;
      return this;
    }
    optionsGroup(heading) {
      if (heading === undefined)
        return this._defaultOptionGroup ?? "";
      this._defaultOptionGroup = heading;
      return this;
    }
    _initOptionGroup(option) {
      if (this._defaultOptionGroup && !option.helpGroupHeading)
        option.helpGroup(this._defaultOptionGroup);
    }
    _initCommandGroup(cmd) {
      if (this._defaultCommandGroup && !cmd.helpGroup())
        cmd.helpGroup(this._defaultCommandGroup);
    }
    nameFromFilename(filename) {
      this._name = path.basename(filename, path.extname(filename));
      return this;
    }
    executableDir(path2) {
      if (path2 === undefined)
        return this._executableDir;
      this._executableDir = path2;
      return this;
    }
    helpInformation(contextOptions) {
      const helper = this.createHelp();
      const context = this._getOutputContext(contextOptions);
      helper.prepareContext({
        error: context.error,
        helpWidth: context.helpWidth,
        outputHasColors: context.hasColors
      });
      const text = helper.formatHelp(this, helper);
      if (context.hasColors)
        return text;
      return this._outputConfiguration.stripColor(text);
    }
    _getOutputContext(contextOptions) {
      contextOptions = contextOptions || {};
      const error = !!contextOptions.error;
      let baseWrite;
      let hasColors;
      let helpWidth;
      if (error) {
        baseWrite = (str) => this._outputConfiguration.writeErr(str);
        hasColors = this._outputConfiguration.getErrHasColors();
        helpWidth = this._outputConfiguration.getErrHelpWidth();
      } else {
        baseWrite = (str) => this._outputConfiguration.writeOut(str);
        hasColors = this._outputConfiguration.getOutHasColors();
        helpWidth = this._outputConfiguration.getOutHelpWidth();
      }
      const write = (str) => {
        if (!hasColors)
          str = this._outputConfiguration.stripColor(str);
        return baseWrite(str);
      };
      return { error, write, hasColors, helpWidth };
    }
    outputHelp(contextOptions) {
      let deprecatedCallback;
      if (typeof contextOptions === "function") {
        deprecatedCallback = contextOptions;
        contextOptions = undefined;
      }
      const outputContext = this._getOutputContext(contextOptions);
      const eventContext = {
        error: outputContext.error,
        write: outputContext.write,
        command: this
      };
      this._getCommandAndAncestors().reverse().forEach((command) => command.emit("beforeAllHelp", eventContext));
      this.emit("beforeHelp", eventContext);
      let helpInformation = this.helpInformation({ error: outputContext.error });
      if (deprecatedCallback) {
        helpInformation = deprecatedCallback(helpInformation);
        if (typeof helpInformation !== "string" && !Buffer.isBuffer(helpInformation)) {
          throw new Error("outputHelp callback must return a string or a Buffer");
        }
      }
      outputContext.write(helpInformation);
      if (this._getHelpOption()?.long) {
        this.emit(this._getHelpOption().long);
      }
      this.emit("afterHelp", eventContext);
      this._getCommandAndAncestors().forEach((command) => command.emit("afterAllHelp", eventContext));
    }
    helpOption(flags, description) {
      if (typeof flags === "boolean") {
        if (flags) {
          if (this._helpOption === null)
            this._helpOption = undefined;
          if (this._defaultOptionGroup) {
            this._initOptionGroup(this._getHelpOption());
          }
        } else {
          this._helpOption = null;
        }
        return this;
      }
      this._helpOption = this.createOption(flags ?? "-h, --help", description ?? "display help for command");
      if (flags || description)
        this._initOptionGroup(this._helpOption);
      return this;
    }
    _getHelpOption() {
      if (this._helpOption === undefined) {
        this.helpOption(undefined, undefined);
      }
      return this._helpOption;
    }
    addHelpOption(option) {
      this._helpOption = option;
      this._initOptionGroup(option);
      return this;
    }
    help(contextOptions) {
      this.outputHelp(contextOptions);
      let exitCode = Number(process2.exitCode ?? 0);
      if (exitCode === 0 && contextOptions && typeof contextOptions !== "function" && contextOptions.error) {
        exitCode = 1;
      }
      this._exit(exitCode, "commander.help", "(outputHelp)");
    }
    addHelpText(position, text) {
      const allowedValues = ["beforeAll", "before", "after", "afterAll"];
      if (!allowedValues.includes(position)) {
        throw new Error(`Unexpected value for position to addHelpText.
Expecting one of '${allowedValues.join("', '")}'`);
      }
      const helpEvent = `${position}Help`;
      this.on(helpEvent, (context) => {
        let helpStr;
        if (typeof text === "function") {
          helpStr = text({ error: context.error, command: context.command });
        } else {
          helpStr = text;
        }
        if (helpStr) {
          context.write(`${helpStr}
`);
        }
      });
      return this;
    }
    _outputHelpIfRequested(args) {
      const helpOption = this._getHelpOption();
      const helpRequested = helpOption && args.find((arg) => helpOption.is(arg));
      if (helpRequested) {
        this.outputHelp();
        this._exit(0, "commander.helpDisplayed", "(outputHelp)");
      }
    }
  }
  function incrementNodeInspectorPort(args) {
    return args.map((arg) => {
      if (!arg.startsWith("--inspect")) {
        return arg;
      }
      let debugOption;
      let debugHost = "127.0.0.1";
      let debugPort = "9229";
      let match;
      if ((match = arg.match(/^(--inspect(-brk)?)$/)) !== null) {
        debugOption = match[1];
      } else if ((match = arg.match(/^(--inspect(-brk|-port)?)=([^:]+)$/)) !== null) {
        debugOption = match[1];
        if (/^\d+$/.test(match[3])) {
          debugPort = match[3];
        } else {
          debugHost = match[3];
        }
      } else if ((match = arg.match(/^(--inspect(-brk|-port)?)=([^:]+):(\d+)$/)) !== null) {
        debugOption = match[1];
        debugHost = match[3];
        debugPort = match[4];
      }
      if (debugOption && debugPort !== "0") {
        return `${debugOption}=${debugHost}:${parseInt(debugPort) + 1}`;
      }
      return arg;
    });
  }
  function useColor() {
    if (process2.env.NO_COLOR || process2.env.FORCE_COLOR === "0" || process2.env.FORCE_COLOR === "false")
      return false;
    if (process2.env.FORCE_COLOR || process2.env.CLICOLOR_FORCE !== undefined)
      return true;
    return;
  }
  exports.Command = Command;
  exports.useColor = useColor;
});

// ../node_modules/commander/index.js
var require_commander = __commonJS((exports) => {
  var { Argument } = require_argument();
  var { Command } = require_command();
  var { CommanderError, InvalidArgumentError } = require_error();
  var { Help } = require_help();
  var { Option } = require_option();
  exports.program = new Command;
  exports.createCommand = (name) => new Command(name);
  exports.createOption = (flags, description) => new Option(flags, description);
  exports.createArgument = (name, description) => new Argument(name, description);
  exports.Command = Command;
  exports.Option = Option;
  exports.Argument = Argument;
  exports.Help = Help;
  exports.CommanderError = CommanderError;
  exports.InvalidArgumentError = InvalidArgumentError;
  exports.InvalidOptionArgumentError = InvalidArgumentError;
});

// ../src/tokenizer.ts
class Tokenizer {
  input;
  position = 0;
  line = 1;
  column = 1;
  inRawContent = false;
  rawContentTag = "";
  constructor(input) {
    this.input = input;
  }
  peek(offset = 0) {
    return this.input[this.position + offset] || "";
  }
  advance(count = 1) {
    for (let i = 0;i < count; i++) {
      if (this.input[this.position] === `
`) {
        this.line++;
        this.column = 1;
      } else {
        this.column++;
      }
      this.position++;
    }
  }
  consume(count = 1) {
    const result = this.input.substring(this.position, this.position + count);
    this.advance(count);
    return result;
  }
  consumeWhile(predicate) {
    let result = "";
    while (this.position < this.input.length && predicate(this.peek())) {
      result += this.consume();
    }
    return result;
  }
  skipWhitespace() {
    this.consumeWhile((char) => /\s/.test(char));
  }
  isNameStartChar(char) {
    return /[a-zA-Z_:]/.test(char);
  }
  isNameChar(char) {
    return /[a-zA-Z0-9_:.-]/.test(char);
  }
  parseName() {
    if (!this.isNameStartChar(this.peek())) {
      throw new Error(`Invalid name start character at line ${this.line}, column ${this.column}`);
    }
    return this.consumeWhile((char) => this.isNameChar(char));
  }
  parseAttributeValue() {
    const quote = this.peek();
    if (quote !== '"' && quote !== "'") {
      throw new Error(`Expected quote at line ${this.line}, column ${this.column}`);
    }
    this.consume();
    const value = this.consumeWhile((char) => char !== quote);
    this.consume();
    return value;
  }
  parseAttributes() {
    const attributes = new Map;
    while (this.position < this.input.length) {
      this.skipWhitespace();
      if (this.peek() === ">" || this.peek() === "/" && this.peek(1) === ">") {
        break;
      }
      const name = this.parseName();
      this.skipWhitespace();
      if (this.peek() !== "=") {
        attributes.set(name, "true");
        continue;
      }
      this.consume();
      this.skipWhitespace();
      const value = this.parseAttributeValue();
      attributes.set(name, value);
    }
    return attributes;
  }
  parseComment() {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    this.consume(4);
    let value = "";
    while (this.position < this.input.length) {
      if (this.peek() === "-" && this.peek(1) === "-" && this.peek(2) === ">") {
        this.consume(3);
        break;
      }
      value += this.consume();
    }
    return {
      type: "Comment" /* Comment */,
      value,
      position: start,
      line: startLine,
      column: startColumn
    };
  }
  parseProcessingInstruction() {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    this.consume(2);
    const target = this.parseName();
    this.skipWhitespace();
    let data = "";
    while (this.position < this.input.length) {
      if (this.peek() === "?" && this.peek(1) === ">") {
        this.consume(2);
        break;
      }
      data += this.consume();
    }
    return {
      type: "ProcessingInstruction" /* ProcessingInstruction */,
      value: target + (data ? " " + data : ""),
      position: start,
      line: startLine,
      column: startColumn
    };
  }
  parseDocType() {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    this.consume(9);
    let depth = 1;
    let value = "";
    while (this.position < this.input.length && depth > 0) {
      const char = this.consume();
      value += char;
      if (char === "<")
        depth++;
      if (char === ">")
        depth--;
    }
    return {
      type: "DocType" /* DocType */,
      value: value.slice(0, -1).trim(),
      position: start,
      line: startLine,
      column: startColumn
    };
  }
  parseTransclusion() {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    this.consume(2);
    let selector = "";
    while (this.position < this.input.length) {
      if (this.peek() === ">" && this.peek(1) === ">") {
        this.consume(2);
        break;
      }
      selector += this.consume();
    }
    return {
      type: "Transclusion" /* Transclusion */,
      value: selector.trim(),
      position: start,
      line: startLine,
      column: startColumn
    };
  }
  parseTag() {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    this.consume();
    if (this.peek() === "=") {
      this.consume();
      this.skipWhitespace();
      const name2 = this.parseName();
      this.skipWhitespace();
      if (this.peek() !== "=" || this.peek(1) !== ">") {
        throw new Error(`Expected '=>' for sandwich tag at line ${this.line}, column ${this.column}`);
      }
      this.consume(2);
      return {
        type: "SandwichTag" /* SandwichTag */,
        value: name2,
        position: start,
        line: startLine,
        column: startColumn
      };
    }
    if (this.peek() === ")") {
      let captureCount2 = 0;
      while (this.peek() === ")") {
        captureCount2++;
        this.consume();
      }
      this.skipWhitespace();
      const name2 = this.parseName();
      this.skipWhitespace();
      if (this.peek() !== ">") {
        throw new Error(`Expected '>' for backward capture tag at line ${this.line}, column ${this.column}`);
      }
      this.consume();
      return {
        type: "BackwardCaptureTag" /* BackwardCaptureTag */,
        value: name2,
        captureCount: captureCount2,
        position: start,
        line: startLine,
        column: startColumn
      };
    }
    if (this.peek() === "/") {
      this.consume();
      if (this.peek() === "#") {
        this.consume();
        this.skipWhitespace();
        if (this.peek() !== ">") {
          throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
        }
        this.consume();
        return {
          type: "CloseTag" /* CloseTag */,
          value: "#",
          position: start,
          line: startLine,
          column: startColumn
        };
      }
      const name2 = this.parseName();
      if (this.peek() === "!") {
        this.consume();
      }
      this.skipWhitespace();
      if (this.peek() !== ">") {
        throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
      }
      this.consume();
      return {
        type: "CloseTag" /* CloseTag */,
        value: name2,
        position: start,
        line: startLine,
        column: startColumn
      };
    }
    if (this.peek() === "#") {
      this.consume();
      let fragmentId = "";
      if (this.peek() !== ">" && this.peek() !== " " && this.peek() !== "\t" && this.peek() !== `
` && this.peek() !== "\r") {
        fragmentId = this.consumeWhile((char) => /[a-zA-Z0-9_-]/.test(char));
      }
      this.skipWhitespace();
      const attributes2 = this.parseAttributes();
      this.skipWhitespace();
      if (this.peek() === "/" && this.peek(1) === ">") {
        this.consume(2);
        return {
          type: "SelfClosingTag" /* SelfClosingTag */,
          value: "#" + fragmentId,
          position: start,
          line: startLine,
          column: startColumn,
          attributes: attributes2
        };
      }
      if (this.peek() !== ">") {
        throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
      }
      this.consume();
      return {
        type: "OpenTag" /* OpenTag */,
        value: "#" + fragmentId,
        position: start,
        line: startLine,
        column: startColumn,
        attributes: attributes2
      };
    }
    const name = this.parseName();
    let isRawContent = false;
    if (this.peek() === "!") {
      isRawContent = true;
      this.consume();
    }
    this.skipWhitespace();
    let captureCount = 0;
    while (this.peek() === "(") {
      captureCount++;
      this.consume();
    }
    if (isRawContent && captureCount > 0) {}
    let attributes = new Map;
    if (captureCount === 0) {
      attributes = this.parseAttributes();
      this.skipWhitespace();
      if (this.peek() === "/" && this.peek(1) === ">") {
        this.consume(2);
        return {
          type: "SelfClosingTag" /* SelfClosingTag */,
          value: name + (isRawContent ? "!" : ""),
          position: start,
          line: startLine,
          column: startColumn,
          attributes
        };
      }
    }
    if (this.peek() !== ">") {
      throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
    }
    this.consume();
    if (captureCount > 0) {
      if (isRawContent) {
        const capturedLines = [];
        let lineStart = this.position;
        while (this.position < this.input.length && this.peek() !== `
` && this.peek() !== "\r") {
          this.consume();
        }
        const firstLineContent = this.input.substring(lineStart, this.position);
        const firstLineIsEmpty = firstLineContent.trim() === "";
        if (!firstLineIsEmpty) {
          capturedLines.push(firstLineContent);
          for (let i = 1;i < captureCount && this.position < this.input.length; i++) {
            if (this.peek() === "\r" && this.peek(1) === `
`) {
              this.consume(2);
            } else if (this.peek() === `
` || this.peek() === "\r") {
              this.consume();
            } else {
              break;
            }
            lineStart = this.position;
            while (this.position < this.input.length && this.peek() !== `
` && this.peek() !== "\r") {
              this.consume();
            }
            capturedLines.push(this.input.substring(lineStart, this.position));
          }
        } else {
          if (this.peek() === "\r" && this.peek(1) === `
`) {
            this.consume(2);
          } else if (this.peek() === `
` || this.peek() === "\r") {
            this.consume();
          }
          for (let i = 0;i < captureCount && this.position < this.input.length; i++) {
            if (i > 0) {
              if (this.peek() === "\r" && this.peek(1) === `
`) {
                this.consume(2);
              } else if (this.peek() === `
` || this.peek() === "\r") {
                this.consume();
              } else {
                break;
              }
            }
            lineStart = this.position;
            while (this.position < this.input.length && this.peek() !== `
` && this.peek() !== "\r") {
              this.consume();
            }
            capturedLines.push(this.input.substring(lineStart, this.position));
          }
          if (capturedLines.length > 0) {
            let minIndent = Infinity;
            for (const line of capturedLines) {
              if (line.trim()) {
                const match = line.match(/^(\s*)/);
                if (match && match[1]) {
                  minIndent = Math.min(minIndent, match[1].length);
                }
              }
            }
            if (minIndent > 0 && minIndent < Infinity) {
              for (let i = 0;i < capturedLines.length; i++) {
                const line = capturedLines[i];
                if (line !== undefined) {
                  capturedLines[i] = line.substring(minIndent);
                }
              }
            }
          }
        }
        return {
          type: "RawOpenTag" /* RawOpenTag */,
          value: name,
          position: start,
          line: startLine,
          column: startColumn,
          attributes: new Map,
          capturedContent: capturedLines.join(`
`),
          captureCount
        };
      }
      return {
        type: "ForwardCaptureTag" /* ForwardCaptureTag */,
        value: name,
        captureCount,
        position: start,
        line: startLine,
        column: startColumn,
        attributes: new Map
      };
    }
    return {
      type: isRawContent ? "RawOpenTag" /* RawOpenTag */ : "OpenTag" /* OpenTag */,
      value: name,
      position: start,
      line: startLine,
      column: startColumn,
      attributes
    };
  }
  parseText() {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    const text = this.consumeWhile((char) => char !== "<");
    return {
      type: "Text" /* Text */,
      value: text,
      position: start,
      line: startLine,
      column: startColumn
    };
  }
  parseRawContent(tagName) {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    const closePattern = `</${tagName}>`;
    const closeIndex = this.input.indexOf(closePattern, this.position);
    if (closeIndex === -1) {
      throw new Error(`Unclosed raw content tag: ${tagName}`);
    }
    const content = this.input.substring(this.position, closeIndex);
    this.position = closeIndex;
    for (let i = 0;i < content.length; i++) {
      if (content[i] === `
`) {
        this.line++;
        this.column = 1;
      } else {
        this.column++;
      }
    }
    return {
      type: "Text" /* Text */,
      value: content,
      position: start,
      line: startLine,
      column: startColumn
    };
  }
  nextToken() {
    if (this.inRawContent) {
      if (this.peek() === "<" && this.peek(1) === "/" && this.input.substring(this.position + 2, this.position + 2 + this.rawContentTag.length) === this.rawContentTag) {
        this.inRawContent = false;
        const closeTag = this.parseTag();
        this.rawContentTag = "";
        return closeTag;
      }
      return this.parseRawContent(this.rawContentTag);
    }
    if (this.position >= this.input.length) {
      return {
        type: "EOF" /* EOF */,
        value: "",
        position: this.position,
        line: this.line,
        column: this.column
      };
    }
    if (this.peek() === "<") {
      if (this.peek(1) === "<") {
        return this.parseTransclusion();
      }
      if (this.peek(1) === "!" && this.peek(2) === "-" && this.peek(3) === "-") {
        return this.parseComment();
      }
      if (this.peek(1) === "?") {
        return this.parseProcessingInstruction();
      }
      if (this.input.substring(this.position, this.position + 9).toUpperCase() === "<!DOCTYPE") {
        return this.parseDocType();
      }
      const tag = this.parseTag();
      const hasCaptured = tag.capturedContent !== undefined;
      if (tag.type === "RawOpenTag" /* RawOpenTag */ && !hasCaptured) {
        this.inRawContent = true;
        this.rawContentTag = tag.value;
      }
      return tag;
    }
    return this.parseText();
  }
  tokenize() {
    const tokens = [];
    let token;
    do {
      token = this.nextToken();
      tokens.push(token);
    } while (token.type !== "EOF" /* EOF */);
    return tokens;
  }
}
var init_tokenizer = () => {};

// ../src/types.ts
var init_types = () => {};

// ../src/capture-parser.ts
var exports_capture_parser = {};
__export(exports_capture_parser, {
  shouldSplitTextAtTag: () => shouldSplitTextAtTag,
  processCaptureOperators: () => processCaptureOperators
});
function hasCaptureOperators(node) {
  if (node.type === "Element" /* Element */) {
    const element = node;
    if (element.__forwardCapture || element.__backwardCapture || element.__sandwichCapture) {
      return true;
    }
  }
  if ("children" in node) {
    for (const child of node.children) {
      if (hasCaptureOperators(child)) {
        return true;
      }
    }
  }
  return false;
}
function processCaptureOperators(node) {
  if (!hasCaptureOperators(node)) {
    return node;
  }
  return processNodeWithCaptures(node);
}
function processNodeWithCaptures(node, isTemp = false) {
  if (!("children" in node)) {
    return node;
  }
  const processedChildren = [];
  let i = 0;
  while (i < node.children.length) {
    const child = node.children[i];
    if (child.type === "Comment" /* Comment */) {
      processedChildren.push(child);
      i++;
      continue;
    }
    if (child.type === "Element" /* Element */) {
      const element = child;
      if (isTemp && (element.__sandwichCapture || element.__backwardCapture)) {
        processedChildren.push(element);
        i++;
        continue;
      }
      if (element.__forwardCapture) {
        const captureCount = element.__forwardCapture;
        let rawSiblingsNeeded = 0;
        let effectiveCount = 0;
        let idx = i + 1;
        while (idx < node.children.length && effectiveCount < captureCount) {
          const sib = node.children[idx];
          if (sib.type === "Comment" /* Comment */) {
            rawSiblingsNeeded++;
            idx++;
            continue;
          }
          rawSiblingsNeeded++;
          effectiveCount++;
          if (sib.type === "Element" /* Element */ && sib.__forwardCapture) {
            const consumeCount = sib.__forwardCapture;
            let consumed = 0;
            let scanIdx = idx + 1;
            while (scanIdx < node.children.length && consumed < consumeCount) {
              if (node.children[scanIdx].type !== "Comment" /* Comment */) {
                consumed++;
                rawSiblingsNeeded++;
              }
              scanIdx++;
            }
            idx = scanIdx;
          } else {
            idx++;
          }
        }
        const toProcess = [];
        for (let j = i + 1;j <= i + rawSiblingsNeeded && j < node.children.length; j++) {
          toProcess.push(node.children[j]);
        }
        const remaining = [];
        for (let j = i + rawSiblingsNeeded + 1;j < node.children.length; j++) {
          remaining.push(node.children[j]);
        }
        let processedSiblings = toProcess;
        if (toProcess.length > 0) {
          const tempDoc = {
            type: "Document" /* Document */,
            children: toProcess
          };
          for (const sib of toProcess) {
            sib.parent = tempDoc;
          }
          const processedDoc = processNodeWithCaptures(tempDoc, true);
          processedSiblings = "children" in processedDoc ? processedDoc.children : [];
          for (const sib of processedSiblings) {
            sib.parent = node;
          }
        }
        const toCapture = [];
        let capturedCount = 0;
        for (const sib of processedSiblings) {
          if (capturedCount >= captureCount)
            break;
          if (sib.type !== "Comment" /* Comment */) {
            toCapture.push(sib);
            capturedCount++;
          }
        }
        const processedElement = {
          type: element.type,
          tagName: element.tagName,
          attributes: element.attributes,
          children: [...element.children, ...toCapture],
          parent: element.parent,
          isFragment: element.isFragment,
          fragmentId: element.fragmentId,
          isRawContent: element.isRawContent
        };
        for (const child2 of toCapture) {
          child2.parent = processedElement;
        }
        const uncaptured = processedSiblings.filter((s) => !toCapture.includes(s));
        processedElement.children = processedElement.children.map((child2) => processNodeWithCaptures(child2, isTemp));
        processedChildren.push(processedElement);
        for (const sib of uncaptured) {
          processedChildren.push(sib);
        }
        i = i + rawSiblingsNeeded + 1;
        continue;
      }
      if (element.__backwardCapture) {
        const captureCount = element.__backwardCapture;
        const captured = capturePreviousSiblings(processedChildren, captureCount);
        for (let j = 0;j < captured.nodes.length; j++) {
          processedChildren.pop();
        }
        element.children = [...captured.nodes, ...element.children];
        for (const capturedNode of captured.nodes) {
          capturedNode.parent = element;
        }
        const processedElement = processNodeWithCaptures(element);
        processedChildren.push(processedElement);
        i++;
        continue;
      }
      if (element.__sandwichCapture) {
        const prevNodes = [];
        if (processedChildren.length > 0) {
          for (let j = processedChildren.length - 1;j >= 0; j--) {
            if (processedChildren[j].type !== "Comment" /* Comment */) {
              prevNodes.push(processedChildren[j]);
              processedChildren.splice(j, 1);
              break;
            }
          }
        }
        const nextNodes = [];
        for (let j = i + 1;j < node.children.length; j++) {
          const nextChild = node.children[j];
          if (nextChild.type !== "Comment" /* Comment */) {
            const processedNext = processNodeWithCaptures(nextChild);
            nextNodes.push(processedNext);
            i = j;
            break;
          }
        }
        const processedElement = {
          type: element.type,
          tagName: element.tagName,
          attributes: element.attributes,
          children: element.children.map((child2) => processNodeWithCaptures(child2)),
          parent: element.parent,
          isFragment: element.isFragment,
          fragmentId: element.fragmentId,
          isRawContent: element.isRawContent
        };
        processedElement.children = [...prevNodes, ...nextNodes, ...processedElement.children];
        for (const capturedNode of [...prevNodes, ...nextNodes]) {
          capturedNode.parent = processedElement;
        }
        processedChildren.push(processedElement);
        i++;
        continue;
      }
    }
    const processedChild = processNodeWithCaptures(child);
    processedChildren.push(processedChild);
    i++;
  }
  return {
    ...node,
    children: processedChildren
  };
}
function capturePreviousSiblings(processedNodes, count) {
  const captured = [];
  let capturedCount = 0;
  for (let i = processedNodes.length - 1;i >= 0 && capturedCount < count; i--) {
    const node = processedNodes[i];
    if (node.type === "Comment" /* Comment */) {
      continue;
    }
    captured.unshift(node);
    capturedCount++;
  }
  return { nodes: captured };
}
function shouldSplitTextAtTag(text, tagPosition) {
  let lastNewline = -1;
  for (let i = tagPosition - 1;i >= 0; i--) {
    if (text[i] === `
`) {
      lastNewline = i;
      break;
    }
  }
  if (lastNewline === -1) {
    return false;
  }
  for (let i = lastNewline + 1;i < tagPosition; i++) {
    if (text[i] !== " " && text[i] !== "\t") {
      return false;
    }
  }
  return true;
}
var init_capture_parser = __esm(() => {
  init_types();
});

// ../src/parser.ts
var exports_parser = {};
__export(exports_parser, {
  StmlParser: () => StmlParser
});

class StmlParser {
  tokens;
  position = 0;
  preserveCaptureOperators = false;
  constructor(input, options) {
    const tokenizer = new Tokenizer(input);
    this.tokens = tokenizer.tokenize();
    this.preserveCaptureOperators = options?.preserveCaptureOperators ?? false;
  }
  peek() {
    return this.tokens[this.position] || { type: "EOF" /* EOF */, value: "", position: 0, line: 0, column: 0 };
  }
  consume() {
    return this.tokens[this.position++] || { type: "EOF" /* EOF */, value: "", position: 0, line: 0, column: 0 };
  }
  expect(type) {
    const token = this.consume();
    if (token.type !== type) {
      throw new Error(`Expected ${type} but got ${token.type} at line ${token.line}, column ${token.column}`);
    }
    return token;
  }
  parseElement() {
    const openTag = this.expect("OpenTag" /* OpenTag */);
    const isFragment = openTag.value.startsWith("#");
    const fragmentId = isFragment ? openTag.value.substring(1) : undefined;
    const element = {
      type: "Element" /* Element */,
      tagName: isFragment ? "#" : openTag.value,
      attributes: openTag.attributes || new Map,
      children: [],
      isFragment,
      fragmentId: fragmentId || undefined
    };
    if (!isFragment) {
      const [localName, prefix] = this.parseQName(openTag.value);
      element.tagName = localName;
      if (prefix) {
        element.namespacePrefix = prefix;
      }
    }
    while (this.peek().type !== "CloseTag" /* CloseTag */ && this.peek().type !== "EOF" /* EOF */) {
      const child = this.parseNode();
      if (child) {
        child.parent = element;
        element.children.push(child);
      }
    }
    const closeTag = this.expect("CloseTag" /* CloseTag */);
    const expectedClose = isFragment ? "#" : openTag.value;
    if (closeTag.value !== expectedClose) {
      throw new Error(`Mismatched tags: expected </${openTag.value}> but got </${closeTag.value}> at line ${closeTag.line}, column ${closeTag.column}`);
    }
    return element;
  }
  parseRawElement() {
    const openTag = this.expect("RawOpenTag" /* RawOpenTag */);
    const element = {
      type: "Element" /* Element */,
      tagName: openTag.value,
      attributes: openTag.attributes || new Map,
      children: [],
      isRawContent: true
    };
    const [localName, prefix] = this.parseQName(openTag.value);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }
    if (openTag.capturedContent !== undefined) {
      if (this.preserveCaptureOperators) {
        element.captureDirection = "forward";
        element.captureCount = openTag.captureCount || 1;
      } else {
        const textNode = {
          type: "Text" /* Text */,
          content: openTag.capturedContent
        };
        textNode.parent = element;
        element.children.push(textNode);
      }
      return element;
    }
    if (this.peek().type === "Text" /* Text */) {
      const textToken = this.consume();
      const trimmedContent = this.smartTrimWhitespace(textToken.value);
      if (trimmedContent) {
        const textNode = {
          type: "Text" /* Text */,
          content: trimmedContent
        };
        textNode.parent = element;
        element.children.push(textNode);
      }
    }
    const closeTag = this.expect("CloseTag" /* CloseTag */);
    if (closeTag.value !== openTag.value) {
      throw new Error(`Mismatched tags: expected </${openTag.value}> but got </${closeTag.value}> at line ${closeTag.line}, column ${closeTag.column}`);
    }
    return element;
  }
  parseSelfClosingElement() {
    const tag = this.expect("SelfClosingTag" /* SelfClosingTag */);
    const isFragment = tag.value.startsWith("#");
    const fragmentId = isFragment ? tag.value.substring(1) : undefined;
    const element = {
      type: "Element" /* Element */,
      tagName: isFragment ? "#" : tag.value,
      attributes: tag.attributes || new Map,
      children: [],
      isFragment,
      fragmentId: fragmentId || undefined
    };
    if (!isFragment) {
      const [localName, prefix] = this.parseQName(tag.value);
      element.tagName = localName;
      if (prefix) {
        element.namespacePrefix = prefix;
      }
    }
    return element;
  }
  smartTrimWhitespace(text) {
    if (!text.includes(`
`)) {
      return text.trim();
    }
    const lines = text.split(`
`);
    while (lines.length > 0 && lines[0]?.trim() === "") {
      lines.shift();
    }
    while (lines.length > 0 && lines[lines.length - 1]?.trim() === "") {
      lines.pop();
    }
    if (lines.length === 0) {
      return "";
    }
    let minIndent = Infinity;
    for (const line of lines) {
      if (line.length > 0 && line.trim() !== "") {
        const match = line.match(/^[ \t]*/);
        const leadingSpaces = match ? match[0].length : 0;
        minIndent = Math.min(minIndent, leadingSpaces);
      }
    }
    if (minIndent === Infinity) {
      return "";
    }
    const dedented = lines.map((line) => {
      if (line.trim() === "") {
        return "";
      }
      return line.substring(minIndent);
    });
    return dedented.join(`
`);
  }
  parseText() {
    const token = this.expect("Text" /* Text */);
    let content = token.value;
    if (content.startsWith(`
`) || content.endsWith(`
`)) {
      content = this.smartTrimWhitespace(content);
    } else {
      content = token.value;
    }
    if (content.trim().length === 0) {
      return null;
    }
    return {
      type: "Text" /* Text */,
      content
    };
  }
  parseComment() {
    const token = this.expect("Comment" /* Comment */);
    return {
      type: "Comment" /* Comment */,
      content: token.value
    };
  }
  parseProcessingInstruction() {
    const token = this.expect("ProcessingInstruction" /* ProcessingInstruction */);
    const firstSpaceIndex = token.value.search(/\s/);
    let target;
    let data;
    if (firstSpaceIndex === -1) {
      target = token.value;
      data = "";
    } else {
      target = token.value.substring(0, firstSpaceIndex);
      data = token.value.substring(firstSpaceIndex + 1).trim();
    }
    return {
      type: "ProcessingInstruction" /* ProcessingInstruction */,
      target,
      data
    };
  }
  parseDocType() {
    const token = this.expect("DocType" /* DocType */);
    return {
      type: "DocType" /* DocType */,
      declaration: token.value
    };
  }
  parseQName(name) {
    const parts = name.split(":");
    if (parts.length === 1) {
      return [parts[0] || "", undefined];
    } else if (parts.length === 2) {
      return [parts[1] || "", parts[0]];
    } else {
      throw new Error(`Invalid qualified name: ${name}`);
    }
  }
  parseNode() {
    const token = this.peek();
    switch (token.type) {
      case "OpenTag" /* OpenTag */:
        return this.parseElement();
      case "RawOpenTag" /* RawOpenTag */:
        return this.parseRawElement();
      case "SelfClosingTag" /* SelfClosingTag */:
        return this.parseSelfClosingElement();
      case "ForwardCaptureTag" /* ForwardCaptureTag */:
        return this.parseForwardCaptureElement();
      case "BackwardCaptureTag" /* BackwardCaptureTag */:
        return this.parseBackwardCaptureElement();
      case "SandwichTag" /* SandwichTag */:
        return this.parseSandwichElement();
      case "Text" /* Text */:
        return this.parseText();
      case "Comment" /* Comment */:
        return this.parseComment();
      case "ProcessingInstruction" /* ProcessingInstruction */:
        return this.parseProcessingInstruction();
      case "DocType" /* DocType */:
        return this.parseDocType();
      case "Transclusion" /* Transclusion */:
        return this.parseTransclusion();
      case "EOF" /* EOF */:
        return null;
      default:
        throw new Error(`Unexpected token type: ${token.type} at line ${token.line}, column ${token.column}`);
    }
  }
  parseTransclusion() {
    const token = this.expect("Transclusion" /* Transclusion */);
    return {
      type: "Transclusion" /* Transclusion */,
      selector: token.value
    };
  }
  parseForwardCaptureElement() {
    const token = this.expect("ForwardCaptureTag" /* ForwardCaptureTag */);
    const tagName = token.value.endsWith("!") ? token.value.slice(0, -1) : token.value;
    const isRawContent = token.value.endsWith("!");
    const element = {
      type: "Element" /* Element */,
      tagName,
      attributes: token.attributes || new Map,
      children: [],
      isRawContent,
      captureDirection: "forward",
      captureCount: token.captureCount
    };
    if (!this.preserveCaptureOperators) {
      element.__forwardCapture = token.captureCount;
    }
    const [localName, prefix] = this.parseQName(tagName);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }
    return element;
  }
  parseBackwardCaptureElement() {
    const token = this.expect("BackwardCaptureTag" /* BackwardCaptureTag */);
    const element = {
      type: "Element" /* Element */,
      tagName: token.value,
      attributes: token.attributes || new Map,
      children: [],
      captureDirection: "backward",
      captureCount: token.captureCount
    };
    if (!this.preserveCaptureOperators) {
      element.__backwardCapture = token.captureCount;
    }
    const [localName, prefix] = this.parseQName(token.value);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }
    return element;
  }
  parseSandwichElement() {
    const token = this.expect("SandwichTag" /* SandwichTag */);
    const element = {
      type: "Element" /* Element */,
      tagName: token.value,
      attributes: token.attributes || new Map,
      children: [],
      captureDirection: "sandwich"
    };
    if (!this.preserveCaptureOperators) {
      element.__sandwichCapture = true;
    }
    const [localName, prefix] = this.parseQName(token.value);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }
    return element;
  }
  parse() {
    const document = {
      type: "Document" /* Document */,
      children: []
    };
    while (this.peek().type !== "EOF" /* EOF */) {
      const node = this.parseNode();
      if (node) {
        node.parent = document;
        document.children.push(node);
        if (node.type === "DocType" /* DocType */ && !document.docType) {
          document.docType = node;
        } else if (node.type === "Element" /* Element */ && !document.rootElement) {
          document.rootElement = node;
        }
      }
    }
    if (!this.preserveCaptureOperators) {
      const { processCaptureOperators: processCaptureOperators2 } = (init_capture_parser(), __toCommonJS(exports_capture_parser));
      const processedDocument = processCaptureOperators2(document);
      return processedDocument;
    }
    return document;
  }
}
var init_parser = __esm(() => {
  init_tokenizer();
  init_types();
});

// ../src/utils.ts
function isElement(node) {
  return node.type === "Element" /* Element */;
}
function isText(node) {
  return node.type === "Text" /* Text */;
}
function isDocument(node) {
  return node.type === "Document" /* Document */;
}
function getTextContent(node) {
  if (isText(node)) {
    return node.content;
  }
  if (isElement(node) || isDocument(node)) {
    return node.children.map(getTextContent).join("");
  }
  return "";
}
function toStmlString(node, indent = 0) {
  return serializeNode(node, indent, "stml");
}
function toXmlString(node, indent = 0) {
  return serializeNode(node, indent, "xml");
}
function getOuterStml(node) {
  return toStmlString(node, 0);
}
function getOuterXml(node) {
  return toXmlString(node, 0);
}
function getInnerStml(node) {
  if (!("children" in node)) {
    return "";
  }
  const elementNode = node;
  return elementNode.children.map((child) => toStmlString(child, 0)).join("");
}
function getInnerXml(node) {
  if (!("children" in node)) {
    return "";
  }
  const elementNode = node;
  return elementNode.children.map((child) => toXmlString(child, 0)).join("");
}
function serializeChildren(node, indent, mode, joinStr = `
`) {
  const serialized = [];
  let skipNext = false;
  for (let i = 0;i < node.children.length; i++) {
    const child = node.children[i];
    if (skipNext) {
      skipNext = false;
      continue;
    }
    if (child?.type === "Element" /* Element */) {
      const element = child;
      if ((element.captureDirection === "forward" || element.captureDirection === "sandwich") && element.children.length === 0 && i < node.children.length - 1) {
        const nextSibling = node.children[i + 1];
        if (nextSibling?.type === "Text" /* Text */) {
          skipNext = true;
        }
      }
    }
    if (child) {
      serialized.push(serializeNode(child, indent, mode));
    }
  }
  return serialized.join(joinStr);
}
function serializeNode(node, indent, mode) {
  const spaces = "  ".repeat(indent);
  switch (node.type) {
    case "Document" /* Document */:
      return serializeChildren(node, indent, mode);
    case "Transclusion" /* Transclusion */:
      return `${spaces}<<${node.selector}>>`;
    case "Element" /* Element */:
      if (mode === "stml" && node.captureDirection && node.captureDirection !== "none") {
        return serializeCaptureElement(node, indent, mode);
      }
      const attrs = Array.from(node.attributes.entries()).map(([key, value]) => {
        if (value === "true" && mode === "stml") {
          return key;
        }
        return `${key}="${escapeStml(value)}"`;
      }).join(" ");
      if (node.isFragment) {
        if (mode === "xml") {
          const xmlTag = "stml:fragment";
          let xmlAttrs = attrs;
          if (node.fragmentId) {
            const idAttr = `id="${node.fragmentId}"`;
            xmlAttrs = xmlAttrs ? `${idAttr} ${xmlAttrs}` : idAttr;
          }
          if (node.children.length === 0) {
            return `${spaces}<${xmlTag}${xmlAttrs ? " " + xmlAttrs : ""}/>`;
          }
          const hasTextOnly2 = node.children.every((child) => child.type === "Text" /* Text */);
          if (hasTextOnly2) {
            const content = node.children.map((child) => serializeNode(child, 0, mode)).join("");
            return `${spaces}<${xmlTag}${xmlAttrs ? " " + xmlAttrs : ""}>${content}</${xmlTag}>`;
          }
          const children2 = serializeChildren(node, indent + 1, mode);
          return `${spaces}<${xmlTag}${xmlAttrs ? " " + xmlAttrs : ""}>
${children2}
${spaces}</${xmlTag}>`;
        } else {
          const fragmentTag = node.fragmentId ? `#${node.fragmentId}` : "#";
          if (node.children.length === 0) {
            return `${spaces}<${fragmentTag}${attrs ? " " + attrs : ""}/>`;
          }
          const hasTextOnly2 = node.children.every((child) => child.type === "Text" /* Text */);
          if (hasTextOnly2) {
            const content = node.children.map((child) => serializeNode(child, 0, mode)).join("");
            return `${spaces}<${fragmentTag}${attrs ? " " + attrs : ""}>${content}</#>`;
          }
          const children2 = serializeChildren(node, indent + 1, mode);
          return `${spaces}<${fragmentTag}${attrs ? " " + attrs : ""}>
${children2}
${spaces}</#>`;
        }
      }
      const openTag = mode === "xml" && node.isRawContent ? `${node.namespacePrefix ? node.namespacePrefix + ":" : ""}${node.tagName}` : `${node.namespacePrefix ? node.namespacePrefix + ":" : ""}${node.tagName}${node.isRawContent && mode === "stml" ? "!" : ""}`;
      if (node.children.length === 0) {
        if (mode === "xml" && node.isRawContent) {
          return `${spaces}<${openTag}${attrs ? " " + attrs : ""}></${node.namespacePrefix ? node.namespacePrefix + ":" : ""}${node.tagName}>`;
        }
        return `${spaces}<${openTag}${attrs ? " " + attrs : ""}/>`;
      }
      const hasTextOnly = node.children.every((child) => child.type === "Text" /* Text */);
      if (hasTextOnly) {
        let content = node.children.map((child) => serializeNode(child, 0, mode)).join("");
        if (mode === "xml" && node.isRawContent && content) {
          content = `<![CDATA[${content}]]>`;
        }
        return `${spaces}<${openTag}${attrs ? " " + attrs : ""}>${content}</${node.namespacePrefix ? node.namespacePrefix + ":" : ""}${node.tagName}>`;
      }
      const children = serializeChildren(node, indent + 1, mode);
      return `${spaces}<${openTag}${attrs ? " " + attrs : ""}>
${children}
${spaces}</${node.namespacePrefix ? node.namespacePrefix + ":" : ""}${node.tagName}>`;
    case "Text" /* Text */:
      const parent = node.parent;
      const shouldEscape = !parent?.isRawContent;
      const text = shouldEscape ? escapeStml(node.content) : node.content;
      return indent === 0 ? text : spaces + text;
    case "Comment" /* Comment */:
      return `${spaces}<!--${node.content}-->`;
    case "ProcessingInstruction" /* ProcessingInstruction */:
      return `${spaces}<?${node.target}${node.data ? " " + node.data : ""}?>`;
    case "DocType" /* DocType */:
      return `${spaces}<!DOCTYPE ${node.declaration}>`;
    default:
      return "";
  }
}
function escapeStml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function serializeCaptureElement(node, indent = 0, mode = "stml") {
  const spaces = "  ".repeat(indent);
  const tagName = `${node.namespacePrefix ? node.namespacePrefix + ":" : ""}${node.tagName}${node.isRawContent ? "!" : ""}`;
  const attrs = Array.from(node.attributes.entries()).map(([key, value]) => {
    if (value === "true" && mode === "stml") {
      return key;
    }
    return `${key}="${escapeStml(value)}"`;
  }).join(" ");
  const attrStr = attrs ? " " + attrs : "";
  const captureCount = node.captureCount || 1;
  switch (node.captureDirection) {
    case "forward": {
      const captureOp = "(".repeat(captureCount);
      if (node.children.length === 0) {
        const parent = node.parent;
        if (parent && "children" in parent) {
          const nodeIndex = parent.children.indexOf(node);
          if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
            const nextSibling = parent.children[nodeIndex + 1];
            if (nextSibling && nextSibling.type === "Text" /* Text */) {
              return `${spaces}<${tagName}${attrStr} ${captureOp}>${nextSibling.content}`;
            }
          }
        }
        return `${spaces}<${tagName}${attrStr} ${captureOp}>`;
      }
      const hasTextOnly = node.children.every((child) => child.type === "Text" /* Text */);
      if (hasTextOnly) {
        const content = node.children.map((child) => serializeNode(child, 0, mode)).join("");
        return `${spaces}<${tagName}${attrStr} ${captureOp}>${content}`;
      }
      const children = node.children.map((child) => serializeNode(child, indent + 1, mode)).join(`
`);
      return `${spaces}<${tagName}${attrStr} ${captureOp}>
${children}`;
    }
    case "backward": {
      const captureOp = ")".repeat(captureCount);
      return `${spaces}<${captureOp} ${tagName}${attrStr}>`;
    }
    case "sandwich": {
      if (node.children.length === 0) {
        const parent = node.parent;
        if (parent && "children" in parent) {
          const nodeIndex = parent.children.indexOf(node);
          if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
            const nextSibling = parent.children[nodeIndex + 1];
            if (nextSibling && nextSibling.type === "Text" /* Text */) {
              return `${spaces}<= ${tagName}${attrStr} =>${nextSibling.content}`;
            }
          }
        }
        return `${spaces}<= ${tagName}${attrStr} =>`;
      }
      const hasTextOnly = node.children.every((child) => child.type === "Text" /* Text */);
      if (hasTextOnly) {
        const content = node.children.map((child) => serializeNode(child, 0, mode)).join("");
        return `${spaces}<= ${tagName}${attrStr} =>${content}`;
      }
      const children = node.children.map((child) => serializeNode(child, indent + 1, mode)).join(`
`);
      return `${spaces}<= ${tagName}${attrStr} =>
${children}`;
    }
    default:
      return "";
  }
}
var init_utils = __esm(() => {
  init_types();
});

// ../src/selector.ts
class SelectorParser {
  input;
  position = 0;
  constructor(selector) {
    this.input = selector.trim();
  }
  peek() {
    return this.input[this.position] || "";
  }
  consume() {
    return this.input[this.position++] || "";
  }
  consumeWhile(predicate) {
    let result = "";
    while (this.position < this.input.length && predicate(this.peek())) {
      result += this.consume();
    }
    return result;
  }
  skipWhitespace() {
    this.consumeWhile((c) => /\s/.test(c));
  }
  parseIdentifier() {
    return this.consumeWhile((c) => /[a-zA-Z0-9_-]/.test(c));
  }
  parseClassIdentifier() {
    let result = "";
    while (this.position < this.input.length) {
      const part = this.consumeWhile((c) => /[a-zA-Z0-9_-]/.test(c));
      result += part;
      if (this.peek() === ":") {
        const colons = this.consumeWhile((c) => c === ":");
        result += colons;
        if (this.position >= this.input.length || !/[a-zA-Z0-9_-]/.test(this.peek())) {
          break;
        }
      } else {
        break;
      }
    }
    return result;
  }
  parseAttributeSelector() {
    this.consume();
    this.skipWhitespace();
    const name = this.parseIdentifier();
    this.skipWhitespace();
    let operator;
    let value;
    if (this.peek() !== "]") {
      operator = this.consume();
      if (operator === "~" || operator === "|" || operator === "^" || operator === "$" || operator === "*") {
        operator += this.consume();
      }
      this.skipWhitespace();
      if (this.peek() === '"' || this.peek() === "'") {
        const quote = this.consume();
        value = this.consumeWhile((c) => c !== quote);
        this.consume();
      } else {
        value = this.consumeWhile((c) => c !== "]" && !/\s/.test(c));
      }
      this.skipWhitespace();
    }
    this.consume();
    return {
      type: "Attribute" /* Attribute */,
      attribute: {
        name,
        operator,
        value
      }
    };
  }
  parsePseudoClass() {
    this.consume();
    const name = this.parseIdentifier();
    let args;
    if (this.peek() === "(") {
      this.consume();
      args = this.consumeWhile((c) => c !== ")");
      this.consume();
    }
    return { pseudoClass: name, pseudoArgs: args };
  }
  parseSimpleSelector() {
    let selector;
    if (this.peek() === "*") {
      this.consume();
      selector = { type: "Universal" /* Universal */ };
    } else if (this.peek() === "#") {
      this.consume();
      if (this.peek() === "*") {
        this.consume();
        selector = { type: "Fragment" /* Fragment */ };
      } else if (this.peek() === "#") {
        this.consume();
        const prefix = this.consumeWhile((c) => /[0-9a-zA-Z-]/.test(c));
        selector = { type: "UuidPrefix" /* UuidPrefix */, value: prefix };
      } else {
        const id = this.parseIdentifier();
        if (id) {
          selector = { type: "Id" /* Id */, value: id };
        } else {
          selector = { type: "Fragment" /* Fragment */ };
        }
      }
    } else if (this.peek() === ".") {
      this.consume();
      const className = this.parseClassIdentifier();
      selector = { type: "Class" /* Class */, value: className };
    } else if (this.peek() === "[") {
      selector = this.parseAttributeSelector();
    } else if (this.peek() === ":") {
      const { pseudoClass, pseudoArgs } = this.parsePseudoClass();
      selector = { type: "Pseudo" /* Pseudo */, pseudoClass, pseudoArgs };
    } else if (/[a-zA-Z]/.test(this.peek())) {
      const tag = this.parseIdentifier();
      selector = { type: "Tag" /* Tag */, value: tag };
    }
    while (this.position < this.input.length) {
      if (this.peek() === ".") {
        this.consume();
        const className = this.parseClassIdentifier();
        selector = combineSelectors(selector, { type: "Class" /* Class */, value: className });
      } else if (this.peek() === "#") {
        this.consume();
        if (this.peek() === "#") {
          this.consume();
          const prefix = this.consumeWhile((c) => /[0-9a-zA-Z-]/.test(c));
          selector = combineSelectors(selector, { type: "UuidPrefix" /* UuidPrefix */, value: prefix });
        } else {
          const id = this.parseIdentifier();
          selector = combineSelectors(selector, { type: "Id" /* Id */, value: id });
        }
      } else if (this.peek() === "[") {
        const attrSel = this.parseAttributeSelector();
        selector = combineSelectors(selector, attrSel);
      } else if (this.peek() === ":") {
        const { pseudoClass, pseudoArgs } = this.parsePseudoClass();
        selector = combineSelectors(selector, { type: "Pseudo" /* Pseudo */, pseudoClass, pseudoArgs });
      } else {
        break;
      }
    }
    return selector || { type: "Universal" /* Universal */ };
  }
  parseCombinator() {
    this.skipWhitespace();
    if (this.peek() === ">") {
      this.consume();
      this.skipWhitespace();
      return ">" /* Child */;
    } else if (this.peek() === "+") {
      this.consume();
      this.skipWhitespace();
      return "+" /* AdjacentSibling */;
    } else if (this.peek() === "~") {
      this.consume();
      this.skipWhitespace();
      return "~" /* GeneralSibling */;
    } else if (this.position < this.input.length) {
      return " " /* Descendant */;
    }
    return null;
  }
  parse() {
    const selector = this.parseSimpleSelector();
    const combinator = this.parseCombinator();
    if (combinator && this.position < this.input.length) {
      selector.combinator = combinator;
      selector.next = this.parse();
    }
    return selector;
  }
}
function combineSelectors(base, additional) {
  return {
    type: base.type,
    value: base.value,
    attribute: additional.attribute || base.attribute,
    pseudoClass: additional.pseudoClass || base.pseudoClass,
    pseudoArgs: additional.pseudoArgs || base.pseudoArgs,
    ...additional.type === "Class" /* Class */ && base.type === "Tag" /* Tag */ && {
      type: "Tag" /* Tag */,
      value: base.value,
      _classes: additional.value
    },
    ...additional.type === "Id" /* Id */ && {
      _id: additional.value
    },
    _compound: true,
    _parts: [...base._parts || [base], additional]
  };
}
function matchesSelector(element, selector) {
  const parts = [];
  let current = selector;
  while (current) {
    parts.push({
      sel: { ...current, next: undefined, combinator: undefined },
      comb: current.combinator
    });
    current = current.next;
  }
  const rightmost = parts[parts.length - 1];
  if (!rightmost) {
    return false;
  }
  if (rightmost.sel._compound && rightmost.sel._parts) {
    for (const part of rightmost.sel._parts) {
      if (!matchesSimpleSelector(element, part)) {
        return false;
      }
    }
  } else if (!matchesSimpleSelector(element, rightmost.sel)) {
    return false;
  }
  if (parts.length === 1) {
    return true;
  }
  let currentEl = element;
  for (let i = parts.length - 2;i >= 0; i--) {
    const part = parts[i];
    if (!part)
      continue;
    const combinator = part.comb;
    if (!combinator)
      continue;
    const found = findMatchingElement(currentEl, part.sel, combinator);
    if (!found)
      return false;
    currentEl = found;
  }
  return true;
}
function findMatchingElement(element, selector, combinator, crossFragmentBoundary = false) {
  switch (combinator) {
    case " " /* Descendant */:
      let ancestor = element.parent;
      while (ancestor) {
        if (ancestor.type === "Element" /* Element */) {
          const ancestorEl = ancestor;
          if (!crossFragmentBoundary && ancestorEl.isFragment) {
            return null;
          }
          if (matchesSimpleSelector(ancestorEl, selector)) {
            return ancestorEl;
          }
        }
        ancestor = ancestor.parent;
      }
      return null;
    case ">" /* Child */:
      const parent = element.parent;
      if (parent?.type === "Element" /* Element */ && matchesSimpleSelector(parent, selector)) {
        return parent;
      }
      return null;
    case "+" /* AdjacentSibling */:
      if (!element.parent || element.parent.type !== "Element" /* Element */ && element.parent.type !== "Document" /* Document */) {
        return null;
      }
      const siblings = "children" in element.parent ? element.parent.children.filter((c) => c.type === "Element" /* Element */) : [];
      const index = siblings.indexOf(element);
      if (index <= 0)
        return null;
      const prevSib = siblings[index - 1];
      if (matchesSimpleSelector(prevSib, selector)) {
        return prevSib;
      }
      return null;
    case "~" /* GeneralSibling */:
      if (!element.parent || element.parent.type !== "Element" /* Element */ && element.parent.type !== "Document" /* Document */) {
        return null;
      }
      const allSiblings = "children" in element.parent ? element.parent.children.filter((c) => c.type === "Element" /* Element */) : [];
      const currentIndex = allSiblings.indexOf(element);
      for (let i = currentIndex - 1;i >= 0; i--) {
        if (matchesSimpleSelector(allSiblings[i], selector)) {
          return allSiblings[i];
        }
      }
      return null;
  }
}
function matchesSimpleSelector(element, selector) {
  switch (selector.type) {
    case "Universal" /* Universal */:
      return true;
    case "Tag" /* Tag */:
      return element.tagName === selector.value;
    case "Id" /* Id */:
      if (element.attributes.get("id") === selector.value) {
        return true;
      }
      if (element.isFragment) {
        if (element.fragmentId === selector.value && selector.value !== "") {
          return true;
        }
      }
      return false;
    case "Class" /* Class */:
      const classAttr = element.attributes.get("class")?.split(/\s+/) || [];
      const labelsAttr = element.attributes.get("labels")?.split(/\s+/) || [];
      const classes = [...classAttr, ...labelsAttr];
      const selectorClasses = selector.value?.split(/\s+/) || [];
      return selectorClasses.every((cls) => {
        if (cls.endsWith("::")) {
          const namespace = cls.slice(0, -2);
          return classes.some((c) => {
            return c.startsWith(namespace + "::");
          });
        } else {
          return classes.includes(cls);
        }
      });
    case "Attribute" /* Attribute */:
      if (!selector.attribute)
        return false;
      const attrValue = element.attributes.get(selector.attribute.name);
      if (!selector.attribute.operator) {
        return attrValue !== undefined;
      } else if (!attrValue) {
        return false;
      } else {
        const expected = selector.attribute.value || "";
        switch (selector.attribute.operator) {
          case "=":
            return attrValue === expected;
          case "~=":
            return attrValue.split(/\s+/).includes(expected);
          case "|=":
            return attrValue === expected || attrValue.startsWith(expected + "-");
          case "^=":
            return attrValue.startsWith(expected);
          case "$=":
            return attrValue.endsWith(expected);
          case "*=":
            return attrValue.includes(expected);
          default:
            return false;
        }
      }
    case "Fragment" /* Fragment */:
      return element.isFragment || false;
    case "Pseudo" /* Pseudo */:
      return matchesPseudoClass(element, selector.pseudoClass || "", selector.pseudoArgs);
    case "UuidPrefix" /* UuidPrefix */:
      const uuidValue = element.attributes.get("uuid");
      const nidValue = element.attributes.get("nid");
      if (!selector.value || selector.value.trim() === "")
        return false;
      const normalizedPrefix = selector.value.replace(/-/g, "").toLowerCase().replace(/o/g, "0");
      if (uuidValue) {
        const normalizedUuid = uuidValue.replace(/-/g, "").toLowerCase();
        if (normalizedUuid.startsWith(normalizedPrefix)) {
          return true;
        }
      }
      if (nidValue) {
        const normalizedNid = nidValue.replace(/-/g, "").toLowerCase().replace(/o/g, "0");
        if (normalizedNid.startsWith(normalizedPrefix)) {
          return true;
        }
      }
      return false;
    default:
      return false;
  }
}
function matchesPseudoClass(element, pseudoClass, args) {
  switch (pseudoClass) {
    case "first-child":
      const parent = element.parent;
      if (!parent || parent.type !== "Element" /* Element */ && parent.type !== "Document" /* Document */)
        return false;
      const siblings = "children" in parent ? parent.children.filter((c) => c.type === "Element" /* Element */) : [];
      return siblings[0] === element;
    case "last-child":
      const parent2 = element.parent;
      if (!parent2 || parent2.type !== "Element" /* Element */ && parent2.type !== "Document" /* Document */)
        return false;
      const siblings2 = "children" in parent2 ? parent2.children.filter((c) => c.type === "Element" /* Element */) : [];
      return siblings2[siblings2.length - 1] === element;
    case "nth-child":
      if (!args)
        return false;
      const parent3 = element.parent;
      if (!parent3 || parent3.type !== "Element" /* Element */ && parent3.type !== "Document" /* Document */)
        return false;
      const siblings3 = "children" in parent3 ? parent3.children.filter((c) => c.type === "Element" /* Element */) : [];
      const index = siblings3.indexOf(element) + 1;
      return matchesNthExpression(index, args);
    case "empty":
      return element.children.length === 0;
    case "root":
      return !element.parent || element.parent.type === "Document" /* Document */;
    case "not":
      if (!args)
        return false;
      if (args.trim() === "fragment") {
        return !element.isFragment;
      }
      const notSelector = new SelectorParser(args).parse();
      return !matchesSelector(element, notSelector);
    case "is":
      if (!args)
        return false;
      if (args.trim() === "fragment") {
        return !!element.isFragment;
      }
      const isSelector = new SelectorParser(args).parse();
      return matchesSelector(element, isSelector);
    default:
      return false;
  }
}
function matchesNthExpression(index, expression) {
  expression = expression.trim();
  if (expression === "odd") {
    return index % 2 === 1;
  }
  if (expression === "even") {
    return index % 2 === 0;
  }
  if (/^\d+$/.test(expression)) {
    return index === parseInt(expression, 10);
  }
  const match = expression.match(/^(\d*)n([+-]\d+)?$/);
  if (match) {
    const a = match[1] ? parseInt(match[1], 10) : 1;
    const b = match[2] ? parseInt(match[2], 10) : 0;
    if (a === 0) {
      return index === b;
    }
    return (index - b) % a === 0 && (index - b) / a >= 0;
  }
  return false;
}
var init_selector = __esm(() => {
  init_types();
});

// ../src/query.ts
function querySelectorAll(node, selector) {
  const includeFragments = selector.includes("#?");
  if (includeFragments) {
    selector = selector.replace(/#\?/g, "");
  }
  const parsed = new SelectorParser(selector).parse();
  const results = [];
  function traverse(current) {
    if (isElement(current) && matchesSelector(current, parsed)) {
      results.push(current);
    }
    if ((current.type === "Element" /* Element */ || current.type === "Document" /* Document */) && "children" in current) {
      for (const child of current.children) {
        if (isElement(child) && child.isFragment && !includeFragments) {
          if (couldMatchPath(child, parsed)) {
            traverse(child);
          }
          continue;
        }
        traverse(child);
      }
    }
  }
  traverse(node);
  return results;
}
function couldMatchPath(element, selector) {
  let current = selector;
  while (current) {
    if (current.type === "Id" /* Id */ && element.fragmentId === current.value) {
      return true;
    }
    if (current.type === "Fragment" /* Fragment */) {
      return true;
    }
    if (current.type === "UuidPrefix" /* UuidPrefix */) {
      const uuid = element.attributes.get("uuid");
      const nid = element.attributes.get("nid");
      if (uuid || nid) {
        const normalizedPrefix = current.value?.replace(/-/g, "").toLowerCase().replace(/o/g, "0") || "";
        if (uuid) {
          const normalizedUuid = uuid.replace(/-/g, "").toLowerCase();
          if (normalizedUuid.startsWith(normalizedPrefix)) {
            return true;
          }
        }
        if (nid) {
          const normalizedNid = nid.replace(/-/g, "").toLowerCase().replace(/o/g, "0");
          if (normalizedNid.startsWith(normalizedPrefix)) {
            return true;
          }
        }
      }
    }
    current = current.next;
  }
  return false;
}
function matches(element, selector) {
  const parsed = new SelectorParser(selector).parse();
  return matchesSelector(element, parsed);
}
function closest(element, selector) {
  const parsed = new SelectorParser(selector).parse();
  let current = element;
  while (current) {
    if (isElement(current) && matchesSelector(current, parsed)) {
      return current;
    }
    current = current.parent;
  }
  return null;
}
var init_query = __esm(() => {
  init_types();
  init_selector();
  init_utils();
});

// ../src/uuid.ts
function generateUUID() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID().toUpperCase();
  }
  const hexDigits = "0123456789ABCDEF";
  let uuid = "";
  for (let i = 0;i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) {
      uuid += "-";
    } else if (i === 14) {
      uuid += "4";
    } else if (i === 19) {
      uuid += hexDigits[Math.random() * 4 | 8];
    } else {
      uuid += hexDigits[Math.floor(Math.random() * 16)];
    }
  }
  return uuid;
}
function generateNanoId(formatted = true) {
  const alphabet = "0123456789ABCDEFGHIJKLMNPQRSTUVWXYZ";
  let nid = "";
  for (let i = 0;i < 21; i++) {
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const array = new Uint8Array(1);
      crypto.getRandomValues(array);
      nid += alphabet[array[0] % alphabet.length];
    } else {
      nid += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  if (formatted && nid.length === 21) {
    return `${nid.slice(0, 7)}-${nid.slice(7, 14)}-${nid.slice(14, 21)}`;
  }
  return nid;
}
function formatNanoId(nid) {
  const clean = nid.replace(/-/g, "");
  if (clean.length === 21) {
    return `${clean.slice(0, 7)}-${clean.slice(7, 14)}-${clean.slice(14, 21)}`;
  }
  return nid;
}

// ../src/formatter.ts
var exports_formatter = {};
__export(exports_formatter, {
  prettyPrint: () => prettyPrint,
  formatXml: () => formatXml,
  formatStml: () => formatStml,
  StmlFormatter: () => StmlFormatter,
  DEFAULT_FORMAT_OPTIONS: () => DEFAULT_FORMAT_OPTIONS
});

class StmlFormatter {
  options;
  indentString;
  attrIndentString;
  constructor(options = {}) {
    this.options = { ...DEFAULT_FORMAT_OPTIONS, ...options };
    if (typeof this.options.indent === "number") {
      this.indentString = " ".repeat(this.options.indent);
    } else {
      this.indentString = this.options.indent;
    }
    if (this.options.attributeIndent) {
      if (typeof this.options.attributeIndent === "number") {
        this.attrIndentString = " ".repeat(this.options.attributeIndent);
      } else {
        this.attrIndentString = this.options.attributeIndent;
      }
    } else {
      this.attrIndentString = this.indentString;
    }
  }
  format(node, depth = 0) {
    if (node.type === "Document" /* Document */) {
      return this.formatChildren(node.children, depth);
    }
    return this.formatNode(node, depth);
  }
  formatNode(node, depth, previousNode, nextNode) {
    const indent = this.indentString.repeat(depth);
    switch (node.type) {
      case "Document" /* Document */:
        return this.formatChildren(node.children, depth);
      case "Element" /* Element */:
        return this.formatElement(node, depth, previousNode, nextNode);
      case "Text" /* Text */:
        return this.formatText(node, depth);
      case "Comment" /* Comment */:
        return this.formatComment(node.content, depth);
      case "ProcessingInstruction" /* ProcessingInstruction */:
        return `${indent}<?${node.target}${node.data ? " " + node.data : ""}?>`;
      case "DocType" /* DocType */:
        return `${indent}<!DOCTYPE ${node.declaration}>`;
      case "Transclusion" /* Transclusion */: {
        const needsPrefix = previousNode && !this.isBlankLine(previousNode);
        const needsSuffix = nextNode && !this.isBlankLine(nextNode);
        const prefix = needsPrefix ? this.options.newline : "";
        const suffix = needsSuffix ? this.options.newline : "";
        return `${prefix}${indent}<<${node.selector}>>${suffix}`;
      }
      default:
        return "";
    }
  }
  formatChildren(children, depth, skipCaptureLogic = false) {
    const formatted = [];
    let skipNext = false;
    for (let i = 0;i < children.length; i++) {
      if (skipNext) {
        skipNext = false;
        continue;
      }
      const child = children[i];
      const previousNode = i > 0 ? children[i - 1] : undefined;
      const nextNode = i < children.length - 1 ? children[i + 1] : undefined;
      if (!skipCaptureLogic && child?.type === "Element" /* Element */) {
        const element = child;
        if ((element.captureDirection === "forward" || element.captureDirection === "sandwich") && element.children.length === 0 && nextNode) {
          skipNext = true;
        }
      }
      const formattedChild = this.formatNode(child, depth, previousNode, nextNode);
      if (formattedChild !== "") {
        formatted.push(formattedChild);
      }
    }
    return formatted.join(this.options.newline);
  }
  formatCapturedContent(content, depth) {
    return this.formatChildren(content, depth, true);
  }
  isBlankLine(node) {
    return node.type === "Text" /* Text */ && node.content.trim() === "";
  }
  formatElement(node, depth, previousNode, nextNode) {
    const indent = this.indentString.repeat(depth);
    if (node.isFragment) {
      const needsPrefix = previousNode && !this.isBlankLine(previousNode);
      const needsSuffix = nextNode && !this.isBlankLine(nextNode);
      const prefix = needsPrefix ? this.options.newline : "";
      const suffix = needsSuffix ? this.options.newline : "";
      return `${prefix}${this.formatFragment(node, depth)}${suffix}`;
    }
    if (this.options.mode === "stml" && node.captureDirection && node.captureDirection !== "none") {
      if (node.captureDirection === "backward" && node.children.length === 0 && !node.__backwardCapture) {
        return this.formatCaptureElement(node, depth);
      }
      if ((node.captureDirection === "forward" || node.captureDirection === "sandwich") && node.children.length === 0) {
        const parent = node.parent;
        if (parent && "children" in parent) {
          const nodeIndex = parent.children.indexOf(node);
          if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
            const nextSibling = parent.children[nodeIndex + 1];
            if (nextSibling) {
              return this.formatCaptureElement(node, depth);
            }
          }
        }
      }
    }
    const tagName = node.namespacePrefix ? `${node.namespacePrefix}:${node.tagName}` : node.tagName;
    const openTag = node.isRawContent && this.options.mode === "stml" ? `${tagName}!` : tagName;
    const attrs = this.formatAttributes(node, depth);
    if (node.children.length === 0) {
      const space = this.options.compactSelfClosing ? "" : " ";
      return `${indent}<${openTag}${attrs}${space}/>`;
    }
    const isSimpleContent = this.isSimpleContent(node);
    if (isSimpleContent) {
      const content = this.formatInlineContent(node);
      return `${indent}<${openTag}${attrs}>${content}</${tagName}>`;
    }
    const children = this.formatChildren(node.children, depth + 1);
    return `${indent}<${openTag}${attrs}>${this.options.newline}${children}${this.options.newline}${indent}</${tagName}>`;
  }
  formatCaptureElement(node, depth) {
    const indent = this.indentString.repeat(depth);
    const tagName = `${node.namespacePrefix ? node.namespacePrefix + ":" : ""}${node.tagName}${node.isRawContent ? "!" : ""}`;
    const attrs = this.formatAttributes(node, depth);
    const captureCount = node.captureCount || 1;
    switch (node.captureDirection) {
      case "forward": {
        const captureOp = "(".repeat(captureCount);
        let contentToCapture = [];
        if (node.children.length === 0) {
          const parent = node.parent;
          if (parent && "children" in parent) {
            const nodeIndex = parent.children.indexOf(node);
            if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
              const nextSibling = parent.children[nodeIndex + 1];
              if (nextSibling) {
                contentToCapture = [nextSibling];
              }
            }
          }
        } else {
          contentToCapture = node.children;
        }
        if (contentToCapture.length === 0) {
          return `${indent}<${tagName}${attrs} ${captureOp}>`;
        }
        if (captureCount > 1) {
          const children2 = this.formatCapturedContent(contentToCapture, depth + 1);
          return `${indent}<${tagName}${attrs} ${captureOp}>${this.options.newline}${children2}`;
        }
        const firstContent = contentToCapture[0];
        if (firstContent?.type === "Text" /* Text */) {
          const textContent = firstContent.content;
          const fullLine = `${indent}<${tagName}${attrs} ${captureOp}>${textContent}`;
          const lineLength = fullLine.length;
          if (lineLength <= 70) {
            const content = node.isRawContent ? textContent : escapeStml(textContent);
            return `${indent}<${tagName}${attrs} ${captureOp}>${content}`;
          }
        }
        const children = this.formatCapturedContent(contentToCapture, depth + 1);
        return `${indent}<${tagName}${attrs} ${captureOp}>${this.options.newline}${children}`;
      }
      case "backward": {
        const captureOp = ")".repeat(captureCount);
        return `${indent}<${captureOp} ${tagName}${attrs}>`;
      }
      case "sandwich": {
        let contentToCapture = [];
        if (node.children.length === 0) {
          const parent = node.parent;
          if (parent && "children" in parent) {
            const nodeIndex = parent.children.indexOf(node);
            if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
              const nextSibling = parent.children[nodeIndex + 1];
              if (nextSibling) {
                contentToCapture = [nextSibling];
              }
            }
          }
        } else {
          contentToCapture = node.children;
        }
        if (contentToCapture.length === 0) {
          return `${indent}<= ${tagName}${attrs} =>`;
        }
        const isSimpleText = contentToCapture.length === 1 && contentToCapture[0]?.type === "Text" /* Text */;
        if (isSimpleText) {
          const textContent = contentToCapture[0].content;
          const content = node.isRawContent ? textContent : escapeStml(textContent);
          return `${indent}<= ${tagName}${attrs} =>${content}`;
        }
        const children = this.formatCapturedContent(contentToCapture, depth + 1);
        return `${indent}<= ${tagName}${attrs} =>${this.options.newline}${children}`;
      }
      default:
        return this.formatElement({ ...node, captureDirection: undefined }, depth);
    }
  }
  formatFragment(node, depth) {
    const indent = this.indentString.repeat(depth);
    if (this.options.mode === "xml") {
      const attrs = this.formatAttributes(node, depth, true);
      const xmlTag = "stml:fragment";
      if (node.children.length === 0) {
        const space = this.options.compactSelfClosing ? "" : " ";
        return `${indent}<${xmlTag}${attrs}${space}/>`;
      }
      const isSimple = this.isSimpleContent(node);
      if (isSimple) {
        const content = this.formatInlineContent(node);
        return `${indent}<${xmlTag}${attrs}>${content}</${xmlTag}>`;
      }
      const children = node.children.map((child) => this.formatNode(child, depth + 1)).filter((s) => s !== "").join(this.options.newline);
      return `${indent}<${xmlTag}${attrs}>${this.options.newline}${children}${this.options.newline}${indent}</${xmlTag}>`;
    } else {
      const fragmentTag = node.fragmentId ? `#${node.fragmentId}` : "#";
      const attrs = this.formatAttributes(node, depth);
      if (node.children.length === 0) {
        const space = this.options.compactSelfClosing ? "" : " ";
        return `${indent}<${fragmentTag}${attrs}${space}/>`;
      }
      const isSimple = this.isSimpleContent(node);
      if (isSimple) {
        const content = this.formatInlineContent(node);
        return `${indent}<${fragmentTag}${attrs}>${content}</#>`;
      }
      const children = node.children.map((child) => this.formatNode(child, depth + 1)).filter((s) => s !== "").join(this.options.newline);
      return `${indent}<${fragmentTag}${attrs}>${this.options.newline}${children}${this.options.newline}${indent}</#>`;
    }
  }
  formatAttributes(node, depth, includeFragmentId = false) {
    if (node.attributes.size === 0 && (!includeFragmentId || !node.fragmentId)) {
      return "";
    }
    const entries = [];
    if (includeFragmentId && node.fragmentId && this.options.mode === "xml") {
      entries.push(["id", node.fragmentId]);
    }
    for (const [key, value] of node.attributes) {
      if (key === "uuid") {
        if (value === "true") {
          entries.push(["uuid", generateUUID()]);
        } else {
          entries.push(["uuid", value.toUpperCase()]);
        }
      } else if (key === "nid") {
        if (value === "true") {
          entries.push(["nid", generateNanoId()]);
        } else {
          const uppercased = value.toUpperCase().replace(/O/g, "0");
          entries.push(["nid", formatNanoId(uppercased)]);
        }
      } else {
        entries.push([key, value]);
      }
    }
    if (this.options.sortAttributes) {
      entries.sort((a, b) => a[0].localeCompare(b[0]));
    }
    const formatted = entries.map(([key, value]) => {
      if (this.options.mode === "stml" && value === "true" && !key.includes(":")) {
        if (key === "uuid" || key === "nid") {
          return `${key}="${escapeStml(value)}"`;
        }
        return key;
      }
      return `${key}="${escapeStml(value)}"`;
    });
    const shouldSplit = this.shouldSplitAttributes(formatted, depth);
    if (shouldSplit && this.options.indentAttributes) {
      const indent = this.indentString.repeat(depth + 1);
      const attrIndent = indent + this.attrIndentString;
      return this.options.newline + formatted.map((attr) => `${attrIndent}${attr}`).join(this.options.newline);
    }
    return formatted.length > 0 ? " " + formatted.join(" ") : "";
  }
  shouldSplitAttributes(attrs, depth) {
    if (!this.options.maxLineLength) {
      return attrs.length > 3;
    }
    const indent = this.indentString.repeat(depth);
    const inline = indent + "<tag" + attrs.join(" ") + ">";
    return inline.length > this.options.maxLineLength;
  }
  isSimpleContent(node) {
    if (node.children.length === 0)
      return true;
    if (node.children.length > 1)
      return false;
    const child = node.children[0];
    if (child.type !== "Text" /* Text */)
      return false;
    const text = child.content;
    if (!node.isRawContent && text.includes(`
`))
      return false;
    if (this.options.maxLineLength && text.length > 60)
      return false;
    return true;
  }
  formatInlineContent(node) {
    if (node.isRawContent) {
      const textNodes = node.children.filter((n) => n.type === "Text" /* Text */);
      const content = textNodes.map((n) => n.content).join("");
      if (this.options.mode === "xml") {
        return `<![CDATA[${content}]]>`;
      }
      return content;
    }
    return node.children.map((child) => {
      if (child.type === "Text" /* Text */) {
        return escapeStml(child.content);
      }
      return this.formatNode(child, 0, undefined, undefined);
    }).join("");
  }
  formatText(node, depth) {
    const parent = node.parent;
    if (parent?.isRawContent) {
      return node.content;
    }
    if (this.options.preserveWhitespace) {
      return escapeStml(node.content);
    }
    const trimmed = node.content.trim();
    if (!trimmed)
      return "";
    if (!node.content.includes(`
`)) {
      const indent2 = this.indentString.repeat(depth);
      return indent2 + escapeStml(trimmed);
    }
    const lines = node.content.split(`
`);
    const nonEmptyLines = lines.filter((line) => line.trim());
    if (nonEmptyLines.length === 0)
      return "";
    const indent = this.indentString.repeat(depth);
    return indent + escapeStml(trimmed);
  }
  formatComment(content, depth) {
    const indent = this.indentString.repeat(depth);
    if (content.includes(`
`)) {
      const lines = content.split(`
`);
      const formatted = lines.map((line, i) => {
        if (i === 0)
          return `${indent}<!--${line}`;
        if (i === lines.length - 1)
          return `${indent}${line}-->`;
        return `${indent}${line}`;
      }).join(this.options.newline);
      return formatted;
    }
    return `${indent}<!--${content}-->`;
  }
}
function formatStml(node, options) {
  const formatter = new StmlFormatter({ ...options, mode: "stml" });
  return formatter.format(node);
}
function formatXml(node, options) {
  const formatter = new StmlFormatter({ ...options, mode: "xml" });
  return formatter.format(node);
}
function prettyPrint(node, mode = "stml") {
  const formatter = new StmlFormatter({
    mode,
    indent: 2,
    sortAttributes: false,
    maxLineLength: 80
  });
  return formatter.format(node);
}
var DEFAULT_FORMAT_OPTIONS;
var init_formatter = __esm(() => {
  init_types();
  init_utils();
  DEFAULT_FORMAT_OPTIONS = {
    mode: "stml",
    indent: 2,
    newline: `
`,
    preserveWhitespace: false,
    compactSelfClosing: false,
    sortAttributes: false,
    indentAttributes: false
  };
});

// ../src/file-parser.ts
import * as path from "path";
import * as fs from "fs";
function parseStmlFileSync(filePath, options = {}) {
  const absolutePath = path.isAbsolute(filePath) ? filePath : path.join(options.cwd || process.cwd(), filePath);
  const content = fs.readFileSync(absolutePath, "utf-8");
  const parser = new StmlParser(content);
  const doc = parser.parse();
  doc.__fileContext = {
    currentFile: absolutePath,
    cwd: path.dirname(absolutePath)
  };
  return doc;
}
function getFileContext(doc) {
  return doc.__fileContext;
}
function parseStmlWithContext(content, context) {
  const parser = new StmlParser(content);
  const doc = parser.parse();
  doc.__fileContext = context;
  return doc;
}
function isFileSelector(selector) {
  return selector.includes("/") && !selector.includes(" ");
}
function parseFileTransclusionSelector(selector) {
  const trimmed = selector.trim();
  const firstSpaceIndex = trimmed.indexOf(" ");
  if (firstSpaceIndex === -1) {
    if (isFileSelector(trimmed)) {
      return { filePath: trimmed };
    }
    return { innerSelector: trimmed };
  }
  const beforeSpace = trimmed.substring(0, firstSpaceIndex);
  const afterSpace = trimmed.substring(firstSpaceIndex + 1).trim();
  if (beforeSpace.includes("/")) {
    return {
      filePath: beforeSpace,
      innerSelector: afterSpace || undefined
    };
  }
  return { innerSelector: trimmed };
}
function resolveFilePath(filePath, context) {
  if (path.isAbsolute(filePath)) {
    return filePath;
  }
  return path.join(context.cwd, filePath);
}
function loadTransclusionFileSync(filePath, context) {
  try {
    const absolutePath = resolveFilePath(filePath, context);
    return parseStmlFileSync(absolutePath);
  } catch (error) {
    console.error(`Failed to load transclusion file: ${filePath}`, error);
    return null;
  }
}
var init_file_parser = __esm(() => {
  init_parser();
});

// ../src/transclusion.ts
var exports_transclusion = {};
__export(exports_transclusion, {
  resolveTransclusion: () => resolveTransclusion,
  resolveNodeWithTransclusions: () => resolveNodeWithTransclusions,
  hasTransclusions: () => hasTransclusions,
  expandTransclusions: () => expandTransclusions
});
function resolveTransclusion(node, root, options = {}) {
  const { maxDepth = 10, visited = new Set, mode = "stml" } = options;
  if (visited.has(node.selector)) {
    return `<!-- Circular transclusion detected: ${node.selector} -->`;
  }
  if (visited.size >= maxDepth) {
    return `<!-- Maximum transclusion depth reached -->`;
  }
  const { filePath, innerSelector } = parseFileTransclusionSelector(node.selector);
  if (filePath) {
    let fileContext = options.fileContext;
    if (!fileContext) {
      const doc2 = findDocumentRoot(root);
      if (doc2) {
        fileContext = getFileContext(doc2);
      }
    }
    if (!fileContext) {
      return `<!-- File transclusion requires file context: ${node.selector} -->`;
    }
    const fileVisitKey = `file:${filePath}`;
    if (visited.has(fileVisitKey)) {
      return `<!-- Circular file transclusion detected: ${filePath} -->`;
    }
    const loadedDoc = loadTransclusionFileSync(filePath, fileContext);
    if (!loadedDoc) {
      return `<!-- Failed to load file: ${filePath} -->`;
    }
    const newVisited2 = new Set(visited);
    newVisited2.add(fileVisitKey);
    if (innerSelector) {
      const innerNode = {
        type: "Transclusion" /* Transclusion */,
        selector: innerSelector
      };
      const loadedFileContext = getFileContext(loadedDoc);
      return resolveTransclusion(innerNode, loadedDoc, {
        ...options,
        visited: newVisited2,
        fileContext: loadedFileContext
      });
    } else {
      if (loadedDoc.rootElement) {
        return resolveNodeWithTransclusions(loadedDoc.rootElement, loadedDoc, {
          ...options,
          visited: newVisited2,
          fileContext: getFileContext(loadedDoc)
        });
      }
      return `<!-- Empty file: ${filePath} -->`;
    }
  }
  const newVisited = new Set(visited);
  newVisited.add(node.selector);
  const doc = findDocumentRoot(root);
  if (!doc) {
    return `<!-- Cannot find document root for transclusion -->`;
  }
  const matches2 = querySelectorAll(doc, node.selector);
  if (matches2.length === 0) {
    return `<!-- No matches found for selector: ${node.selector} -->`;
  }
  return matches2.map((match) => {
    if (match.isFragment) {
      const resolvedChildren = match.children.map((child) => resolveNodeWithTransclusions(child, doc, { ...options, visited: newVisited })).join("");
      return resolvedChildren;
    } else {
      return resolveNodeWithTransclusions(match, doc, { ...options, visited: newVisited });
    }
  }).join("");
}
function findDocumentRoot(node) {
  if (node.type === "Document" /* Document */) {
    return node;
  }
  let current = node;
  while (current && current.type !== "Document" /* Document */) {
    current = current.parent;
  }
  return current?.type === "Document" /* Document */ ? current : null;
}
function resolveNodeWithTransclusions(node, root, options = {}) {
  const { mode = "stml" } = options;
  if (node.type === "Transclusion" /* Transclusion */) {
    return resolveTransclusion(node, root, options);
  }
  if (node.type === "Element" /* Element */) {
    const expandedChildren = [];
    for (const child of node.children) {
      if (child.type === "Transclusion" /* Transclusion */) {
        const resolved = resolveTransclusion(child, root, options);
        if (resolved.startsWith("<!--")) {
          expandedChildren.push({
            type: "Comment" /* Comment */,
            content: resolved.slice(4, -3).trim(),
            parent: node
          });
        } else {
          try {
            const { StmlParser: StmlParser2 } = (init_parser(), __toCommonJS(exports_parser));
            const parser = new StmlParser2(`<temp>${resolved}</temp>`);
            const tempDoc = parser.parse();
            if (tempDoc.rootElement && tempDoc.rootElement.children.length > 0) {
              for (const parsedChild of tempDoc.rootElement.children) {
                parsedChild.parent = node;
                expandedChildren.push(parsedChild);
              }
            }
          } catch (e) {
            expandedChildren.push({
              type: "Text" /* Text */,
              content: resolved,
              parent: node
            });
          }
        }
      } else {
        const resolvedChild = resolveNodeWithTransclusions(child, root, options);
        if (typeof resolvedChild === "string") {
          try {
            const { StmlParser: StmlParser2 } = (init_parser(), __toCommonJS(exports_parser));
            const parser = new StmlParser2(`<temp>${resolvedChild}</temp>`);
            const tempDoc = parser.parse();
            if (tempDoc.rootElement && tempDoc.rootElement.children.length > 0) {
              for (const parsedChild of tempDoc.rootElement.children) {
                parsedChild.parent = node;
                expandedChildren.push(parsedChild);
              }
            }
          } catch (e) {
            expandedChildren.push({
              type: "Text" /* Text */,
              content: resolvedChild,
              parent: node
            });
          }
        } else {
          expandedChildren.push(child);
        }
      }
    }
    const clonedNode = {
      ...node,
      children: expandedChildren
    };
    return mode === "xml" ? getOuterXml(clonedNode) : getOuterStml(clonedNode);
  }
  return mode === "xml" ? getOuterXml(node) : getOuterStml(node);
}
function hasTransclusions(node) {
  if (node.type === "Transclusion" /* Transclusion */) {
    return true;
  }
  if ("children" in node) {
    return node.children.some((child) => hasTransclusions(child));
  }
  return false;
}
function expandTransclusions(node, options = {}) {
  const { maxDepth = 10, mode = "stml" } = options;
  let root = node;
  while (root.parent && root.type !== "Document" /* Document */) {
    root = root.parent;
  }
  let fileContext = options.fileContext;
  if (!fileContext && node.type === "Document" /* Document */) {
    fileContext = getFileContext(node);
  }
  return expandNode(node, root, {
    ...options,
    visited: new Set,
    fileContext
  });
}
function expandNode(node, root, options) {
  if (node.type === "Transclusion" /* Transclusion */) {
    const resolved = resolveTransclusion(node, root, options);
    if (resolved.startsWith("<!--")) {
      return {
        type: "Comment" /* Comment */,
        content: resolved.slice(4, -3).trim(),
        parent: node.parent
      };
    }
    try {
      const { StmlParser: StmlParser2 } = (init_parser(), __toCommonJS(exports_parser));
      const parser = new StmlParser2(`<temp>${resolved}</temp>`);
      const tempDoc = parser.parse();
      if (tempDoc.rootElement && tempDoc.rootElement.children.length > 0) {
        if (tempDoc.rootElement.children.length === 1) {
          const child = tempDoc.rootElement.children[0];
          child.parent = node.parent;
          return child;
        }
        const fragment = {
          type: "Element" /* Element */,
          tagName: "#",
          isFragment: true,
          attributes: new Map,
          children: tempDoc.rootElement.children.map((child) => {
            child.parent = node.parent;
            return child;
          }),
          parent: node.parent,
          __isTransclusionFragment: true
        };
        return fragment;
      }
    } catch (e) {}
    return {
      type: "Text" /* Text */,
      content: resolved,
      parent: node.parent
    };
  }
  if ("children" in node) {
    const expandedChildren = [];
    for (const child of node.children) {
      const expanded = expandNode(child, root, options);
      if (expanded.type === "Element" /* Element */ && expanded.isFragment && expanded.__isTransclusionFragment) {
        for (const fragmentChild of expanded.children) {
          fragmentChild.parent = node;
          expandedChildren.push(fragmentChild);
        }
      } else {
        expandedChildren.push(expanded);
      }
    }
    return {
      ...node,
      children: expandedChildren
    };
  }
  return node;
}
var init_transclusion = __esm(() => {
  init_types();
  init_query();
  init_utils();
  init_file_parser();
});

// ../node_modules/commander/esm.mjs
var import__ = __toESM(require_commander(), 1);
var {
  program,
  createCommand,
  createArgument,
  createOption,
  CommanderError,
  InvalidArgumentError,
  InvalidOptionArgumentError,
  Command,
  Argument,
  Option,
  Help
} = import__.default;

// stml.ts
import * as fs2 from "fs";
import * as path2 from "path";

// ../src/index.ts
init_parser();
init_tokenizer();
init_types();
init_utils();
init_query();

// ../src/stml.ts
init_types();
init_parser();
init_query();
init_utils();

class Stml {
  nodes;
  constructor(input) {
    if (typeof input === "string") {
      const parser = new StmlParser(input);
      const doc = parser.parse();
      this.nodes = [doc];
    } else if (input instanceof Stml) {
      this.nodes = [...input.nodes];
    } else if (Array.isArray(input)) {
      this.nodes = input;
    } else {
      this.nodes = [input];
    }
  }
  get length() {
    return this.nodes.length;
  }
  get(index) {
    return this.nodes[index];
  }
  first() {
    return new Stml(this.nodes[0] ? [this.nodes[0]] : []);
  }
  last() {
    const last = this.nodes[this.nodes.length - 1];
    return new Stml(last ? [last] : []);
  }
  eq(index) {
    const node = this.nodes[index];
    return new Stml(node ? [node] : []);
  }
  toArray() {
    return [...this.nodes];
  }
  find(selector) {
    const results = [];
    for (const node of this.nodes) {
      const found = querySelectorAll(node, selector);
      results.push(...found);
    }
    const unique = Array.from(new Set(results));
    return new Stml(unique);
  }
  filter(selector) {
    if (typeof selector === "string") {
      const filtered = this.nodes.filter((node) => isElement(node) && matches(node, selector));
      return new Stml(filtered);
    } else {
      const filtered = this.nodes.filter(selector);
      return new Stml(filtered);
    }
  }
  elements() {
    return new Stml(this.nodes.filter(isElement));
  }
  parent() {
    const parents = [];
    for (const node of this.nodes) {
      if (node.parent && !parents.includes(node.parent)) {
        parents.push(node.parent);
      }
    }
    return new Stml(parents);
  }
  parents(selector) {
    const parents = [];
    for (const node of this.nodes) {
      let current = node.parent;
      while (current) {
        if (!parents.includes(current)) {
          if (!selector || isElement(current) && matches(current, selector)) {
            parents.push(current);
          }
        }
        current = current.parent;
      }
    }
    return new Stml(parents);
  }
  closest(selector) {
    const results = [];
    for (const node of this.nodes) {
      if (isElement(node)) {
        const found = closest(node, selector);
        if (found && !results.includes(found)) {
          results.push(found);
        }
      }
    }
    return new Stml(results);
  }
  children(selector) {
    const children = [];
    for (const node of this.nodes) {
      if ((isElement(node) || isDocument(node)) && "children" in node) {
        for (const child of node.children) {
          if (!children.includes(child)) {
            if (!selector || isElement(child) && matches(child, selector)) {
              children.push(child);
            }
          }
        }
      }
    }
    return new Stml(children);
  }
  next(selector) {
    const siblings = [];
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ("children" in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0 && index < parent.children.length - 1) {
            const next = parent.children[index + 1];
            if (next && (!selector || isElement(next) && matches(next, selector))) {
              if (!siblings.includes(next)) {
                siblings.push(next);
              }
            }
          }
        }
      }
    }
    return new Stml(siblings);
  }
  prev(selector) {
    const siblings = [];
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ("children" in parent) {
          const index = parent.children.indexOf(node);
          if (index > 0) {
            const prev = parent.children[index - 1];
            if (prev && (!selector || isElement(prev) && matches(prev, selector))) {
              if (!siblings.includes(prev)) {
                siblings.push(prev);
              }
            }
          }
        }
      }
    }
    return new Stml(siblings);
  }
  siblings(selector) {
    const siblings = [];
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ("children" in parent) {
          for (const child of parent.children) {
            if (child !== node && !siblings.includes(child)) {
              if (!selector || isElement(child) && matches(child, selector)) {
                siblings.push(child);
              }
            }
          }
        }
      }
    }
    return new Stml(siblings);
  }
  each(callback) {
    for (let i = 0;i < this.nodes.length; i++) {
      const result = callback(this.nodes[i], i);
      if (result === false)
        break;
    }
    return this;
  }
  map(callback) {
    return this.nodes.map(callback);
  }
  is(selector) {
    return this.nodes.some((node) => isElement(node) && matches(node, selector));
  }
  hasNodes() {
    return this.nodes.length > 0;
  }
  attr(name, value) {
    if (typeof name === "string" && value === undefined) {
      const firstElement = this.nodes.find(isElement);
      return firstElement?.attributes.get(name);
    }
    for (const node of this.nodes) {
      if (isElement(node)) {
        if (typeof name === "string") {
          node.attributes.set(name, value);
        } else {
          for (const [key, val] of Object.entries(name)) {
            node.attributes.set(key, val);
          }
        }
      }
    }
    return this;
  }
  removeAttr(name) {
    for (const node of this.nodes) {
      if (isElement(node)) {
        node.attributes.delete(name);
      }
    }
    return this;
  }
  hasAttr(name) {
    return this.nodes.some((node) => isElement(node) && node.attributes.has(name));
  }
  text(content) {
    if (content === undefined) {
      return this.nodes.map(getTextContent).join("");
    }
    for (const node of this.nodes) {
      if (isElement(node) || isDocument(node)) {
        node.children = [{
          type: "Text" /* Text */,
          content,
          parent: node
        }];
      } else if (isText(node)) {
        node.content = content;
      }
    }
    return this;
  }
  tagName() {
    const firstElement = this.nodes.find(isElement);
    return firstElement?.tagName;
  }
  get isRawContent() {
    const firstElement = this.nodes.find(isElement);
    return firstElement?.isRawContent;
  }
  addClass(className) {
    for (const node of this.nodes) {
      if (isElement(node)) {
        const current = node.attributes.get("labels") || "";
        const classes = current.split(/\s+/).filter(Boolean);
        if (!classes.includes(className)) {
          classes.push(className);
          node.attributes.set("labels", classes.join(" "));
        }
      }
    }
    return this;
  }
  removeClass(className) {
    for (const node of this.nodes) {
      if (isElement(node)) {
        const current = node.attributes.get("labels") || "";
        const classes = current.split(/\s+/).filter(Boolean);
        const filtered = classes.filter((c) => c !== className);
        if (filtered.length > 0) {
          node.attributes.set("labels", filtered.join(" "));
        } else {
          node.attributes.delete("labels");
        }
      }
    }
    return this;
  }
  toggleClass(className) {
    for (const node of this.nodes) {
      if (isElement(node)) {
        const current = node.attributes.get("labels") || "";
        const classes = current.split(/\s+/).filter(Boolean);
        const index = classes.indexOf(className);
        if (index >= 0) {
          classes.splice(index, 1);
        } else {
          classes.push(className);
        }
        if (classes.length > 0) {
          node.attributes.set("labels", classes.join(" "));
        } else {
          node.attributes.delete("labels");
        }
      }
    }
    return this;
  }
  hasClass(className) {
    return this.nodes.some((node) => {
      if (!isElement(node))
        return false;
      const labels = node.attributes.get("labels") || "";
      const classes = labels.split(/\s+/);
      return classes.includes(className);
    });
  }
  append(content) {
    const nodesToAppend = this.parseContent(content);
    for (const parent of this.nodes) {
      if ((isElement(parent) || isDocument(parent)) && "children" in parent) {
        for (const node of nodesToAppend) {
          const clone = this.cloneNode(node);
          clone.parent = parent;
          parent.children.push(clone);
        }
      }
    }
    return this;
  }
  prepend(content) {
    const nodesToPrepend = this.parseContent(content);
    for (const parent of this.nodes) {
      if ((isElement(parent) || isDocument(parent)) && "children" in parent) {
        for (let i = nodesToPrepend.length - 1;i >= 0; i--) {
          const clone = this.cloneNode(nodesToPrepend[i]);
          clone.parent = parent;
          parent.children.unshift(clone);
        }
      }
    }
    return this;
  }
  remove() {
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ("children" in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0) {
            parent.children.splice(index, 1);
          }
        }
      }
    }
    return this;
  }
  empty() {
    for (const node of this.nodes) {
      if ((isElement(node) || isDocument(node)) && "children" in node) {
        node.children = [];
      }
    }
    return this;
  }
  replaceWith(content) {
    const replacement = this.parseContent(content);
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ("children" in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0) {
            parent.children.splice(index, 1, ...replacement.map((n) => {
              const clone = this.cloneNode(n);
              clone.parent = parent;
              return clone;
            }));
          }
        }
      }
    }
    return this;
  }
  clone() {
    return new Stml(this.nodes.map((node) => this.cloneNode(node)));
  }
  toString() {
    return this.nodes.map((node) => toStmlString(node)).join(`
`);
  }
  format(options) {
    const { formatStml: formatStml2 } = (init_formatter(), __toCommonJS(exports_formatter));
    return this.nodes.map((node) => formatStml2(node, options)).join(`
`);
  }
  formatXml(options) {
    const { formatXml: formatXml2 } = (init_formatter(), __toCommonJS(exports_formatter));
    return this.nodes.map((node) => formatXml2(node, options)).join(`
`);
  }
  prettyPrint(mode = "stml") {
    const { prettyPrint: prettyPrint2 } = (init_formatter(), __toCommonJS(exports_formatter));
    return this.nodes.map((node) => prettyPrint2(node, mode)).join(`
`);
  }
  expandTransclusions(options) {
    const { expandTransclusions: expandTransclusions2 } = (init_transclusion(), __toCommonJS(exports_transclusion));
    const expanded = this.nodes.map((node) => expandTransclusions2(node, options));
    return new Stml(expanded);
  }
  hasTransclusions() {
    const { hasTransclusions: hasTransclusions2 } = (init_transclusion(), __toCommonJS(exports_transclusion));
    return this.nodes.some((node) => hasTransclusions2(node));
  }
  toExpandedString(options) {
    const expanded = this.expandTransclusions(options);
    return expanded.toString();
  }
  root() {
    const roots = [];
    for (const node of this.nodes) {
      if (isDocument(node) && node.rootElement) {
        if (!roots.includes(node.rootElement)) {
          roots.push(node.rootElement);
        }
      } else {
        let current = node;
        while (current?.parent && current.parent.type !== "Document" /* Document */) {
          current = current.parent;
        }
        if (current && !roots.includes(current)) {
          roots.push(current);
        }
      }
    }
    return new Stml(roots);
  }
  document() {
    const docs = [];
    for (const node of this.nodes) {
      if (isDocument(node)) {
        if (!docs.includes(node)) {
          docs.push(node);
        }
      } else {
        let current = node;
        while (current?.parent) {
          current = current.parent;
        }
        if (isDocument(current) && !docs.includes(current)) {
          docs.push(current);
        }
      }
    }
    return new Stml(docs);
  }
  outerHTML() {
    if (this.nodes.length === 0)
      return "";
    return getOuterStml(this.nodes[0]);
  }
  outerStml() {
    return this.outerHTML();
  }
  outerXml() {
    if (this.nodes.length === 0)
      return "";
    return getOuterXml(this.nodes[0]);
  }
  innerHTML() {
    if (this.nodes.length === 0)
      return "";
    return getInnerStml(this.nodes[0]);
  }
  innerStml() {
    return this.innerHTML();
  }
  innerXml() {
    if (this.nodes.length === 0)
      return "";
    return getInnerXml(this.nodes[0]);
  }
  html(content) {
    if (content === undefined) {
      return this.innerHTML();
    }
    const parsed = this.parseContent(content);
    for (const node of this.nodes) {
      if (isElement(node) || isDocument(node)) {
        node.children = [];
        for (const newChild of parsed) {
          const clone = this.cloneNode(newChild);
          clone.parent = node;
          node.children.push(clone);
        }
      }
    }
    return this;
  }
  parseContent(content) {
    if (typeof content === "string") {
      const parser = new StmlParser(content);
      const doc = parser.parse();
      return doc.rootElement ? [doc.rootElement] : doc.children;
    } else if (content instanceof Stml) {
      return content.nodes;
    } else if (Array.isArray(content)) {
      return content;
    } else {
      return [content];
    }
  }
  cloneNode(node) {
    const clone = { ...node, parent: undefined };
    if ("children" in node) {
      clone.children = node.children.map((child) => {
        const childClone = this.cloneNode(child);
        childClone.parent = clone;
        return childClone;
      });
    }
    if ("attributes" in node && node.attributes instanceof Map) {
      clone.attributes = new Map(node.attributes);
    }
    return clone;
  }
}
function stml(input) {
  return new Stml(input);
}
var S = stml;

// ../src/index.ts
init_formatter();
init_transclusion();
init_file_parser();
init_parser();

// stml.ts
var program2 = new Command;
program2.name("stml").description("STML (Structured Text Markup Language) CLI tool").version("1.0.0");
program2.command("convert <input>").alias("to-xml").description("Convert an STML file to XML format").option("-o, --output <file>", "output file (default: stdout)").option("-f, --format", "format/pretty-print the output", false).option("--indent <spaces>", "indentation spaces (default: 2)", "2").action((input, options) => {
  try {
    const inputPath = path2.resolve(input);
    if (!fs2.existsSync(inputPath)) {
      console.error(`Error: File not found: ${inputPath}`);
      process.exit(1);
    }
    const doc = parseStmlFileSync(inputPath);
    const stml2 = S(doc);
    let output;
    if (options.format) {
      output = stml2.formatXml({
        indent: " ".repeat(parseInt(options.indent)),
        sortAttributes: false
      });
    } else {
      output = stml2.outerXml();
    }
    if (options.output) {
      const outputPath = path2.resolve(options.output);
      fs2.writeFileSync(outputPath, output, "utf-8");
      console.log(`\u2705 Converted to XML: ${outputPath}`);
    } else {
      console.log(output);
    }
  } catch (error) {
    console.error(`Error converting file: ${error.message}`);
    process.exit(1);
  }
});
program2.command("resolve <input>").alias("expand").description("Resolve all transclusions in an STML file").option("-o, --output <file>", "output file (default: stdout)").option("-f, --format", "format/pretty-print the output", false).option("--indent <spaces>", "indentation spaces (default: 2)", "2").option("--max-depth <depth>", "maximum transclusion depth (default: 10)", "10").action((input, options) => {
  try {
    const inputPath = path2.resolve(input);
    if (!fs2.existsSync(inputPath)) {
      console.error(`Error: File not found: ${inputPath}`);
      process.exit(1);
    }
    const doc = parseStmlFileSync(inputPath);
    const stml2 = S(doc);
    if (!stml2.hasTransclusions()) {
      console.warn("\u26A0\uFE0F  No transclusions found in the file");
    }
    const expanded = stml2.expandTransclusions({
      maxDepth: parseInt(options.maxDepth)
    });
    let output;
    if (options.format) {
      output = expanded.format({
        indent: " ".repeat(parseInt(options.indent)),
        sortAttributes: false
      });
    } else {
      output = expanded.toString();
    }
    if (options.output) {
      const outputPath = path2.resolve(options.output);
      fs2.writeFileSync(outputPath, output, "utf-8");
      console.log(`\u2705 Resolved transclusions: ${outputPath}`);
    } else {
      console.log(output);
    }
  } catch (error) {
    console.error(`Error resolving file: ${error.message}`);
    process.exit(1);
  }
});
program2.command("format <input>").alias("fmt").description("Format/pretty-print an STML file").option("-o, --output <file>", "output file (default: overwrites input)").option("--indent <spaces>", "indentation spaces (default: 2)", "2").option("--sort-attrs", "sort attributes alphabetically", false).option("--xml", "format as XML instead of STML", false).action((input, options) => {
  try {
    const inputPath = path2.resolve(input);
    if (!fs2.existsSync(inputPath)) {
      console.error(`Error: File not found: ${inputPath}`);
      process.exit(1);
    }
    const doc = parseStmlFileSync(inputPath);
    const stml2 = S(doc);
    const formatOptions = {
      indent: " ".repeat(parseInt(options.indent)),
      sortAttributes: options.sortAttrs
    };
    const output = options.xml ? stml2.formatXml(formatOptions) : stml2.format(formatOptions);
    const outputPath = options.output ? path2.resolve(options.output) : inputPath;
    fs2.writeFileSync(outputPath, output, "utf-8");
    console.log(`\u2705 Formatted: ${outputPath}`);
  } catch (error) {
    console.error(`Error formatting file: ${error.message}`);
    process.exit(1);
  }
});
program2.command("parse <input>").description("Parse an STML file and display its structure").option("--json", "output as JSON", false).option("--stats", "show statistics about the document", false).action((input, options) => {
  try {
    const inputPath = path2.resolve(input);
    if (!fs2.existsSync(inputPath)) {
      console.error(`Error: File not found: ${inputPath}`);
      process.exit(1);
    }
    const doc = parseStmlFileSync(inputPath);
    const stml2 = S(doc);
    if (options.json) {
      const structure = {
        rootElement: doc.rootElement ? {
          tagName: doc.rootElement.tagName,
          attributes: Object.fromEntries(doc.rootElement.attributes),
          childrenCount: doc.rootElement.children.length
        } : null,
        hasTransclusions: stml2.hasTransclusions(),
        fileContext: doc.__fileContext
      };
      console.log(JSON.stringify(structure, null, 2));
    } else if (options.stats) {
      console.log("\uD83D\uDCCA Document Statistics:");
      console.log("\u2500".repeat(30));
      const allElements = stml2.find("*");
      const fragments = stml2.find(":is(fragment)");
      const transclusions = countTransclusions(doc);
      console.log(`Elements: ${allElements.length}`);
      console.log(`Fragments: ${fragments.length}`);
      console.log(`Transclusions: ${transclusions}`);
      console.log(`Has file context: ${!!doc.__fileContext}`);
      if (doc.__fileContext) {
        const context = doc.__fileContext;
        console.log(`Current file: ${path2.basename(context.currentFile)}`);
        console.log(`Working dir: ${context.cwd}`);
      }
    } else {
      console.log(stml2.format({ indent: "  " }));
    }
  } catch (error) {
    console.error(`Error parsing file: ${error.message}`);
    process.exit(1);
  }
});
program2.command("query <input> <selector>").alias("find").description("Query elements in an STML file using CSS selectors").option("--count", "show only the count of matching elements", false).option("--text", "show text content of matching elements", false).option("--attrs", "show attributes of matching elements", false).option("--format <type>", "output format: stml, xml, or text", "stml").action((input, selector, options) => {
  try {
    const inputPath = path2.resolve(input);
    if (!fs2.existsSync(inputPath)) {
      console.error(`Error: File not found: ${inputPath}`);
      process.exit(1);
    }
    const doc = parseStmlFileSync(inputPath);
    const stml2 = S(doc);
    const results = stml2.find(selector);
    if (options.count) {
      console.log(results.length);
    } else if (results.length === 0) {
      console.log("No matching elements found");
    } else {
      console.log(`Found ${results.length} matching element(s):
`);
      results.each((el, i) => {
        console.log(`[${i + 1}] ${el.tagName()}`);
        if (options.attrs) {
          const attrs = el.attributes();
          if (Object.keys(attrs).length > 0) {
            console.log(`    Attributes: ${JSON.stringify(attrs)}`);
          }
        }
        if (options.text) {
          const text = el.text().trim();
          if (text) {
            const preview = text.length > 100 ? text.substring(0, 100) + "..." : text;
            console.log(`    Text: ${preview}`);
          }
        }
        if (options.format !== "text") {
          const formatted = options.format === "xml" ? el.formatXml({ indent: "  " }) : el.format({ indent: "  " });
          console.log("    Content:");
          console.log(formatted.split(`
`).map((line) => "      " + line).join(`
`));
        }
        console.log();
      });
    }
  } catch (error) {
    console.error(`Error querying file: ${error.message}`);
    process.exit(1);
  }
});
program2.command("test <input>").description("Test and analyze STML file features").option("--features", "list all STML features used in the file", false).option("--tree", "show document tree structure", false).option("--capture", "analyze capture operators", false).action((input, options) => {
  try {
    const inputPath = path2.resolve(input);
    if (!fs2.existsSync(inputPath)) {
      console.error(`Error: File not found: ${inputPath}`);
      process.exit(1);
    }
    const content = fs2.readFileSync(inputPath, "utf-8");
    const docWithCaptures = parseStmlWithContext(content, inputPath, {
      preserveCaptureOperators: true
    });
    const docProcessed = parseStmlFileSync(inputPath);
    const stmlWithCaptures = S(docWithCaptures);
    const stmlProcessed = S(docProcessed);
    if (options.features) {
      console.log(`\uD83D\uDCCB STML Features Used:
`);
      const fragments = stmlProcessed.find(":is(fragment)");
      if (fragments.length > 0) {
        console.log(`\u2713 Fragments: ${fragments.length} found`);
      }
      const rawTags = stmlProcessed.find("*").filter((el) => {
        return el.node.isRawContent === true;
      });
      if (rawTags.length > 0) {
        console.log(`\u2713 Raw content tags (!): ${rawTags.length} found`);
      }
      if (stmlProcessed.hasTransclusions()) {
        const count = countTransclusions(docProcessed);
        console.log(`\u2713 Transclusions: ${count} found`);
      }
      const withNamespaces = stmlProcessed.find('*[labels*="::"]');
      if (withNamespaces.length > 0) {
        console.log(`\u2713 Namespaced labels: ${withNamespaces.length} elements`);
      }
      const withUuid = stmlProcessed.find("[uuid]");
      const withNid = stmlProcessed.find("[nid]");
      if (withUuid.length > 0) {
        console.log(`\u2713 UUID attributes: ${withUuid.length} elements`);
      }
      if (withNid.length > 0) {
        console.log(`\u2713 NanoID attributes: ${withNid.length} elements`);
      }
      if (content.includes("<(") || content.includes("(>") || content.includes("<)") || content.includes(")>") || content.includes("<=") || content.includes("=>")) {
        console.log(`\u2713 Capture operators: detected in source`);
      }
    }
    if (options.tree) {
      console.log(`
\uD83C\uDF33 Document Tree Structure:
`);
      printTree(docProcessed.rootElement || docProcessed, 0);
    }
    if (options.capture) {
      console.log(`
\uD83C\uDFAF Capture Operator Analysis:
`);
      console.log("Before capture processing (preserveCaptureOperators: true):");
      console.log(stmlWithCaptures.format({ indent: "  " }));
      console.log(`
After capture processing:`);
      console.log(stmlProcessed.formatXml({ indent: "  " }));
    }
  } catch (error) {
    console.error(`Error testing file: ${error.message}`);
    process.exit(1);
  }
});
program2.command("validate <input>").description("Validate an STML file for syntax errors").option("--quiet", "only show errors", false).action((input, options) => {
  try {
    const inputPath = path2.resolve(input);
    if (!fs2.existsSync(inputPath)) {
      console.error(`Error: File not found: ${inputPath}`);
      process.exit(1);
    }
    const doc = parseStmlFileSync(inputPath);
    if (!options.quiet) {
      console.log(`\u2705 Valid STML file: ${inputPath}`);
    }
    process.exit(0);
  } catch (error) {
    console.error(`\u274C Invalid STML file: ${input}`);
    console.error(`   ${error.message}`);
    process.exit(1);
  }
});
function countTransclusions(node) {
  let count = 0;
  if (node.type === "Transclusion") {
    count++;
  }
  if (node.children) {
    for (const child of node.children) {
      count += countTransclusions(child);
    }
  }
  return count;
}
function printTree(node, depth = 0) {
  const indent = "  ".repeat(depth);
  const prefix = depth === 0 ? "" : "\u251C\u2500 ";
  if (node.type === "Document") {
    console.log("Document");
    if (node.rootElement) {
      printTree(node.rootElement, depth + 1);
    }
    for (const child of node.children || []) {
      printTree(child, depth + 1);
    }
  } else if (node.type === "Element") {
    const attrs = node.attributes.size > 0 ? ` [${Array.from(node.attributes.entries()).map(([k, v]) => `${k}="${v}"`).join(" ")}]` : "";
    const fragment = node.isFragment ? ` (fragment#${node.fragmentId || ""})` : "";
    const raw = node.isRawContent ? "!" : "";
    console.log(`${indent}${prefix}${node.tagName}${raw}${fragment}${attrs}`);
    for (const child of node.children || []) {
      printTree(child, depth + 1);
    }
  } else if (node.type === "Text") {
    const text = node.content.trim();
    if (text) {
      const preview = text.length > 60 ? text.substring(0, 60) + "..." : text;
      console.log(`${indent}${prefix}"${preview}"`);
    }
  } else if (node.type === "Transclusion") {
    console.log(`${indent}${prefix}<<${node.selector}>>`);
  } else if (node.type === "Comment") {
    const preview = node.content.length > 60 ? node.content.substring(0, 60) + "..." : node.content;
    console.log(`${indent}${prefix}<!-- ${preview} -->`);
  }
}
program2.parse(process.argv);
if (!process.argv.slice(2).length) {
  program2.outputHelp();
}
